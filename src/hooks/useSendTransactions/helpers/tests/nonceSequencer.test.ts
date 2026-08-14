import axios from 'axios';
import {
  releaseNonce,
  reserveNonce,
  resetNonceSequencer
} from '../nonceSequencer';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const apiAddress = 'https://example-api.invalid';
const address = 'erd1testaddress';

describe('nonceSequencer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetNonceSequencer();
  });

  it('fetches the real on-chain nonce on the first reservation', async () => {
    mockedAxios.get.mockResolvedValue({ data: { nonce: 5 } });

    const nonce = await reserveNonce({ apiAddress, address });

    expect(nonce).toBe(5);
    expect(mockedAxios.get).toHaveBeenCalledWith(
      `${apiAddress}/accounts/${address}`
    );
  });

  it('assigns sequential nonces without re-fetching on later reservations', async () => {
    mockedAxios.get.mockResolvedValue({ data: { nonce: 5 } });

    const first = await reserveNonce({ apiAddress, address });
    const second = await reserveNonce({ apiAddress, address });
    const third = await reserveNonce({ apiAddress, address });

    expect([first, second, third]).toEqual([5, 6, 7]);
    // Only the first reservation should have hit the network -- this is the
    // core property that prevents two concurrent sends from ever computing
    // the same "current" nonce before either confirms.
    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
  });

  it('serializes concurrent reservations instead of racing them', async () => {
    mockedAxios.get.mockResolvedValue({ data: { nonce: 10 } });

    // Fire many reservations at once, the way two different features
    // (e.g. Guardian and Staking) could if a user acted on both quickly.
    const results = await Promise.all(
      Array.from({ length: 5 }, () => reserveNonce({ apiAddress, address }))
    );

    // Every value must be unique and form a contiguous sequence -- if the
    // queue ever let two calls race, this would contain a duplicate.
    expect([...results].sort((a, b) => a - b)).toEqual([10, 11, 12, 13, 14]);
    expect(new Set(results).size).toBe(5);
  });

  it('rejects instead of guessing when the very first fetch fails', async () => {
    // A silent guess here is exactly what let a stale/polluted nonce slip
    // through live: the fetch failed and the caller fell back to sdk-dapp's
    // own unreliable cached nonce, producing a duplicate transaction behind
    // an already-stuck one. There is no trusted cursor yet to fall back to,
    // so this must surface as a real failure instead.
    mockedAxios.get.mockRejectedValue(new Error('network error'));

    await expect(reserveNonce({ apiAddress, address })).rejects.toThrow(
      'network error'
    );
  });

  it('rejects when the account response is malformed, not just on network failure', async () => {
    mockedAxios.get.mockResolvedValue({ data: {} });

    await expect(reserveNonce({ apiAddress, address })).rejects.toThrow();
  });

  it('does not wedge the queue after a failed reservation', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('network error'));
    await expect(reserveNonce({ apiAddress, address })).rejects.toThrow();

    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
    const nonce = await reserveNonce({ apiAddress, address });
    expect(nonce).toBe(5);
  });

  it('rolls back the most recent reservation on release', async () => {
    mockedAxios.get.mockResolvedValue({ data: { nonce: 5 } });

    const first = await reserveNonce({ apiAddress, address });
    releaseNonce({ apiAddress, address, nonce: first });

    // The next reservation should reuse the released value, not skip past it.
    const second = await reserveNonce({ apiAddress, address });
    expect(second).toBe(first);
  });

  it('does not roll back a reservation that is no longer the most recent one', async () => {
    mockedAxios.get.mockResolvedValue({ data: { nonce: 5 } });

    const first = await reserveNonce({ apiAddress, address });
    const second = await reserveNonce({ apiAddress, address });

    // Releasing `first` after `second` has already been handed out must not
    // rewind the cursor -- that would let a future caller collide with
    // `second`, which is already promised to someone else.
    releaseNonce({ apiAddress, address, nonce: first });

    const third = await reserveNonce({ apiAddress, address });
    expect(third).toBe(second + 1);
  });

  it('re-fetches when the address changes, even with an existing cursor', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
    await reserveNonce({ apiAddress, address });

    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 100 } });
    const otherAddressNonce = await reserveNonce({
      apiAddress,
      address: 'erd1differentaddress'
    });

    expect(otherAddressNonce).toBe(100);
    expect(mockedAxios.get).toHaveBeenCalledTimes(2);
  });

  it('re-fetches when the network (apiAddress) changes, even for the same address', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
    await reserveNonce({ apiAddress, address });

    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 200 } });
    const otherNetworkNonce = await reserveNonce({
      apiAddress: 'https://other-network.invalid',
      address
    });

    expect(otherNetworkNonce).toBe(200);
    expect(mockedAxios.get).toHaveBeenCalledTimes(2);
  });

  it('re-fetches after an explicit reset even for the same address and network', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
    await reserveNonce({ apiAddress, address });

    resetNonceSequencer();

    mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
    await reserveNonce({ apiAddress, address });

    expect(mockedAxios.get).toHaveBeenCalledTimes(2);
  });

  describe('periodic re-validation against the real chain nonce', () => {
    // Reproduces the live incident this hardening was built for: a
    // reservation is broadcast but never confirms (no client-side error, so
    // releaseNonce is never called), and every later reservation just keeps
    // incrementing past the dead one instead of noticing.
    beforeEach(() => {
      jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('does not re-fetch before the validation interval has elapsed', async () => {
      mockedAxios.get.mockResolvedValue({ data: { nonce: 5 } });
      await reserveNonce({ apiAddress, address });

      jest.advanceTimersByTime(10_000);
      await reserveNonce({ apiAddress, address });

      expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    });

    it('catches the cursor up when the real nonce has genuinely progressed', async () => {
      mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
      const first = await reserveNonce({ apiAddress, address });
      expect(first).toBe(5);

      // Some other source (another tab, a direct API call) advanced the real
      // chain nonce to 8 in the meantime.
      jest.advanceTimersByTime(31_000);
      mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 8 } });

      const next = await reserveNonce({ apiAddress, address });
      expect(next).toBe(8);
    });

    it('keeps the existing cursor when a periodic re-validation fetch fails', async () => {
      mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 5 } });
      const first = await reserveNonce({ apiAddress, address });
      expect(first).toBe(5);

      jest.advanceTimersByTime(31_000);
      mockedAxios.get.mockRejectedValueOnce(new Error('transient error'));

      // A trusted cursor already exists -- a transient re-validation
      // failure must not block this reservation.
      const second = await reserveNonce({ apiAddress, address });
      expect(second).toBe(6);
    });

    it('resets the cursor only after a sustained no-progress window, not a single check', async () => {
      mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 18 } });
      // Reserve 18, then 19 -- simulates 18 being a dead transaction that
      // will never confirm, with 19 queued behind it.
      const first = await reserveNonce({ apiAddress, address });
      const second = await reserveNonce({ apiAddress, address });
      expect([first, second]).toEqual([18, 19]);

      // First validation check: real nonce still 18 (nothing confirmed yet).
      // A single check finding no progress isn't enough on its own -- a
      // legitimate transaction can simply still be confirming.
      jest.advanceTimersByTime(31_000);
      mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 18 } });
      const third = await reserveNonce({ apiAddress, address });
      expect(third).toBe(20);

      // Second validation check: real nonce has now shown zero progress for
      // a sustained window (> STUCK_THRESHOLD_MS) -- the queue is genuinely
      // stuck. Cursor should snap back to 18.
      jest.advanceTimersByTime(31_000);
      mockedAxios.get.mockResolvedValueOnce({ data: { nonce: 18 } });
      const fourth = await reserveNonce({ apiAddress, address });
      expect(fourth).toBe(18);
    });
  });
});
