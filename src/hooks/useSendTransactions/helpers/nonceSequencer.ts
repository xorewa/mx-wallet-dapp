import axios from 'axios';

// ---------------------------------------------------------------------------
// Why this exists
// ---------------------------------------------------------------------------
// sdk-dapp's own account nonce (whether read via useGetAccountInfo()'s
// cached state, or "refreshed" via refreshAccount()) is not a raw on-chain
// value: refreshAccount()'s own source fetches the real account, then
// unconditionally overwrites the nonce field with getLatestNonce(), which
// returns max(realNonce, highest nonce ever handed to any tracked send
// session + 1). That high-water-mark never comes back down, including for
// sessions whose send ultimately failed before ever reaching the chain -- so
// a single bad send anywhere in the app permanently inflates the nonce every
// OTHER feature reads afterward, from this same shared store, forever
// (confirmed live: real chain nonce 18, sdk-dapp-derived nonce 19, after an
// unrelated earlier failure). A direct, un-wrapped fetch of the account from
// the API avoids that pollution -- but a *plain* one-shot fetch has its own
// real gap: if two sends start close together, before the first has
// confirmed, both would independently fetch the same "current" nonce and
// collide.
//
// This module closes both problems with a single, module-scoped (i.e. per
// browser tab) queue that serializes nonce assignment across every feature
// that asks, plus a local cursor that only re-fetches the real chain nonce
// when it has to -- every call after the first just increments locally, so
// concurrent callers in the same tab can never be handed the same value.
//
// A THIRD problem surfaced live in production use of this exact module: a
// transaction can be well-formed, broadcast successfully (no client-side
// error to trigger releaseNonce), and *still* never confirm -- e.g. the
// chain rejecting it as "not executable" for a reason the client is never
// told about. Nothing about that looks like a failure to this module, so
// the cursor kept incrementing past it on every later reservation, handing
// out nonces the chain would never reach, compounding with every retry
// (18 stuck -> next reservation 19, also stuck behind it -> 20, also stuck
// behind both...). Periodic re-validation against the real chain nonce
// (see VALIDATION_INTERVAL_MS/STUCK_THRESHOLD_MS below) catches this
// automatically: if the real nonce shows zero progress for a sustained
// window while the cursor is still ahead of it, that's treated as a stuck
// queue and the cursor is snapped back to reality. The window is
// deliberately more than one check apart (not just "one check found no
// progress") so a transaction that's simply still confirming is never
// mistaken for a dead one and reset out from under it.
//
// A FOURTH problem, also surfaced live: on a genuine full page reload (not
// just a soft navigation), this module's in-memory cursor is destroyed as
// expected -- but the very first reservation after that reload still landed
// on a nonce well past the real chain value. The only way that can happen is
// the initial real-nonce fetch failing and silently falling back to
// `fallbackNonce`, which callers pass as sdk-dapp's own account.nonce --
// exactly the polluted, unreliable value described above, and one that (via
// redux-persist) can itself survive a hard reload. Silently trusting an
// unverified nonce for a guarded/real-funds transaction is never an
// acceptable trade-off, regardless of why the fetch failed -- so the very
// first fetch for a given key now throws instead of guessing, forcing the
// caller to surface a real error rather than risk another stuck/duplicate
// transaction. A *periodic re-validation* fetch failing is lower-stakes (an
// already-trusted cursor exists) and is handled by simply skipping that
// check and trying again next interval, without blocking the reservation.
// ---------------------------------------------------------------------------

interface NonceCursor {
  key: string;
  nextNonce: number;
  lastObservedRealNonce: number;
  // Timestamp when lastObservedRealNonce was first seen at its current
  // value -- lets a stuck check require a sustained no-progress window
  // rather than a single unlucky check.
  unchangedSince: number;
  lastValidatedAt: number;
}

let cursor: NonceCursor | null = null;
// A promise chain acting as a mutex: each reservation attaches itself to the
// end of the chain, so reservations always run one at a time, in the order
// they were requested, regardless of which component/hook called in.
let queue: Promise<unknown> = Promise.resolve();

// How often an existing cursor gets re-checked against the real chain nonce.
const VALIDATION_INTERVAL_MS = 30_000;
// The real nonce must show zero progress for this long (spanning at least
// two checks) before a cursor still ahead of it is treated as stuck and
// reset -- kept well above normal confirmation time on a real network so an
// in-flight, still-confirming transaction is never mistaken for a dead one.
const STUCK_THRESHOLD_MS = VALIDATION_INTERVAL_MS * 2;

const cursorKey = (apiAddress: string, address: string) =>
  `${apiAddress}:${address}`;

const fetchRealNonceOrThrow = async (
  apiAddress: string,
  address: string
): Promise<number> => {
  const { data } = await axios.get(`${apiAddress}/accounts/${address}`);
  if (typeof data?.nonce !== 'number') {
    throw new Error(`Malformed account response for ${address}`);
  }
  return data.nonce;
};

// Reserves the next nonce to use for a transaction against `address` on the
// network at `apiAddress`. Safe to call from multiple features/components at
// once -- reservations are queued, never concurrent, so two calls started
// milliseconds apart always get two different, sequential nonces instead of
// racing to fetch the same "current" one.
//
// If the real chain nonce can't be verified, this rejects instead of
// guessing (see "Why this exists" above) -- callers must treat a rejected
// reservation as a failed send, not silently retry with a guessed value.
export const reserveNonce = ({
  apiAddress,
  address
}: {
  apiAddress: string;
  address: string;
}): Promise<number> => {
  const key = cursorKey(apiAddress, address);

  const reservation = queue.then(async () => {
    const now = Date.now();

    if (!cursor || cursor.key !== key) {
      const real = await fetchRealNonceOrThrow(apiAddress, address);
      cursor = {
        key,
        nextNonce: real,
        lastObservedRealNonce: real,
        unchangedSince: now,
        lastValidatedAt: now
      };
    } else if (now - cursor.lastValidatedAt > VALIDATION_INTERVAL_MS) {
      let real: number;
      try {
        real = await fetchRealNonceOrThrow(apiAddress, address);
      } catch (error) {
        // A trusted cursor already exists -- don't block this reservation
        // over a transient re-validation failure, just try again next
        // interval.
        console.error(
          `nonceSequencer: periodic re-validation failed for ${key}, keeping existing cursor`,
          error
        );
        cursor.lastValidatedAt = now;
        const assigned = cursor.nextNonce;
        cursor.nextNonce = assigned + 1;
        return assigned;
      }

      if (real > cursor.lastObservedRealNonce) {
        // The chain has genuinely progressed since the last check -- catch
        // the cursor up to at least that point, but never *down*: earlier
        // reservations this tab already handed out for the gap between the
        // old and new real nonce may still be legitimately in flight.
        cursor.nextNonce = Math.max(cursor.nextNonce, real);
        cursor.lastObservedRealNonce = real;
        cursor.unchangedSince = now;
      } else if (
        cursor.nextNonce > real &&
        now - cursor.unchangedSince > STUCK_THRESHOLD_MS
      ) {
        // The real nonce has shown zero progress for a sustained window,
        // yet this cursor is still ahead of it -- one or more earlier
        // reservations are stuck (broadcast but never confirming, for a
        // reason no client-side error ever surfaced). Snap back to reality
        // instead of letting every later reservation keep compounding on
        // top of a dead one.
        console.error(
          `nonceSequencer: cursor for ${key} stuck at ${cursor.nextNonce}, chain still at ${real} after ${STUCK_THRESHOLD_MS}ms of no progress -- resetting to real nonce.`
        );
        cursor.nextNonce = real;
        cursor.unchangedSince = now;
      }

      cursor.lastValidatedAt = now;
    }

    const assigned = cursor.nextNonce;
    cursor.nextNonce = assigned + 1;
    return assigned;
  });

  // Keep the queue alive even if this particular reservation's fetch fails,
  // so one failure can't wedge every reservation after it.
  queue = reservation.catch(() => undefined);

  return reservation;
};

// Gives a reserved nonce back when it definitely won't be used -- the send
// failed before ever reaching the chain (signing error, network error,
// rejected by the user), not a case where the chain itself later marked the
// transaction "fail" (that nonce was genuinely consumed on-chain and must
// not be reused). Only rolls the cursor back if no later call has already
// reserved past it, so it can never hand out a nonce that's already been
// promised to someone else -- if a later reservation exists, this just
// leaves a harmless gap instead (the chain doesn't require every nonce to
// be used, only that submitted ones are sequential).
export const releaseNonce = ({
  apiAddress,
  address,
  nonce
}: {
  apiAddress: string;
  address: string;
  nonce: number;
}) => {
  const key = cursorKey(apiAddress, address);

  if (cursor && cursor.key === key && cursor.nextNonce === nonce + 1) {
    cursor.nextNonce = nonce;
  }
};

// Call at real session boundaries -- logout, or logging into a different
// address on the same network/tab -- so a later reservation can't reuse a
// cursor left over from a previous session. Reservations already key
// themselves by address+apiAddress and auto-refetch when either changes, so
// this is only needed for the one case that doesn't change the key: logging
// out and back in as the *same* address without switching networks.
export const resetNonceSequencer = () => {
  cursor = null;
};
