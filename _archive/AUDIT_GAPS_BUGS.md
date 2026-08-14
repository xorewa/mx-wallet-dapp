# mx-wallet-dapp — Code-vs-Architecture Audit: Gaps & Bugs

**Method:** audited the actual `xorewa/mx-wallet-dapp` source **against** the companion
`ARCHITECTURE.md` (and the upstream/lite-template patterns it claims). This document lists
**real, source-verified gaps and bugs** — where the code deviates from the intended
architecture or is internally inconsistent. Nothing here is invented; each item cites the
file/line and the exact evidence.

**Evidence label:** every finding is `[SRC]` — read directly from the fork's source this pass.

---

## A. Architecture-intent vs. code reality (gaps)

### A1. `initializeNetwork` is called twice on every network switch — wasteful + a race window `[SRC]`
- `NetworkSwitcher.tsx` calls `initializeNetwork({environment, customNetworkConfig})` (1st).
- It then calls `useRefreshNativeAuthTokenForNetwork`, which calls `initializeNetwork({customNetworkConfig})` **again** (2nd) (`useRefreshNativeAuthTokenForNetwork.ts:47`).
- Both issue the sdk-dapp network init (fetch `/dapp/config` + `/network/config`). The two calls are independent; the second's result is discarded (`initializeNetwork` return not used in the hook). **Impact:** duplicate network-config fetches per switch, and a window where the first init (with `skipFetchFromServer:false`) and the second can interleave. This is a real inefficiency and a latent race, not just cosmetic.

### A2. Redux `changeNetwork` fires before sdk-dapp re-init — transient two-store divergence `[SRC]`
- In `useRefreshNativeAuthTokenForNetwork.ts`: `dispatch(changeNetwork(foundNetwork))` runs at **line 40**, **before** `initializeNetwork` (line 47) and before native-auth refresh (line 62).
- **Consequence:** between line 40 and the completion of `initializeNetwork`, the wallet redux `activeNetwork.apiAddress` points at the new chain while the sdk-dapp store still points at the old. Any render/read in that window (balance via `useGetAccountInfo`, explorer link, `getNetworkConfig`) reads the **old** chain against the **new** redux network. This is exactly the "ldevnet shows devnet balance" failure surface when the subsequent sdk-dapp fetch is CORS-blocked: redux moved, sdk-dapp didn't, so the sdk-dapp-driven balance stays stale.
- The comment at lines 34–39 says the early dispatch is intentional (don't gate redux on native-auth), but the side effect — sdk-dapp lagging redux — is a genuine architectural fragility the code does not guard.

### A3. Faucet re-mints native-auth before POST — but the token may still be stale for the *previous* network `[SRC]`
- `FaucetContent.tsx` re-mints `refreshNativeAuthTokenLogin` before `requestFunds` (to avoid a 403 from a stale/null token). It sets the interceptor with the new token. This is a **workaround** for the A2 ordering: because redux switches before native-auth re-mint, the faucet must re-mint defensively. The need for this workaround is itself evidence that the switch ordering (A2) leaves the native-auth token pointing at the wrong chain transiently.

### A4. ldevnet has no build profile — runtime-only network `[SRC]`
- `sharedNetworks.ts` defines `ldevnet`, but there is **no `config.ldevnet.ts`** and **no `copy-ldevnet-config`** script (`package.json` scripts list devnet/testnet/mainnet/sovereign/sovereign-test/placeholder only). So ldevnet can only be reached via runtime `NetworkSwitcher`, never as a build-default. This is a **documented gap** relative to the "complete profile per network" rule (every other network has a profile + copy script).

### A5. Native-auth "block hash needed" is not satisfied on chain-sim networks `[SRC]`
- The FileProvider/login flow signs a native-auth token; minting requires the chain's `/dapp/config` + recent block data. On `sovereign`/`ldevnet` (bare chain-simulator, gateway-only), the gatewayAdapter maps accounts/network-config/transactions but **tokens/nfts are mapped to `null` and cancelled** (`getGatewayConfigForCurrentRequest.ts` → `value === null` → `source.cancel(...)`). Native-auth token mint and full dashboard data therefore **cannot** complete against a bare chain-sim. This is the infrastructure gap behind the ldevnet failures — the code correctly assumes a full API the network doesn't provide.

---

## B. Concrete bugs (code defects)

### B1. `getGatewayConfigForCurrentRequest` cancels token/NFT requests but does not short-circuit cleanly `[SRC]`
- File: `utils/adapter/gatewayAdapter/helpers/getGatewayConfigForCurrentRequest.ts`.
- For tokens/nfts (`value === null`) it calls `source.cancel(...)` and attaches the cancel token — **inside** a `forEach` that continues iterating other endpoint keys after cancellation. The mutation of `newConfig.url` happens before the null-check for some keys. Cancelling mid-loop and continuing to mutate config is fragile; a cancelled axios request throws a `Cancel` that callers must distinguish from real errors. The RTK endpoints (`tokens.endpoint.ts`, `nfts.endpoint.ts`) do not special-case this, so on a gateway-only network the token/NFT queries **fail with a cancel error surfaced as a generic failure** rather than a clean "not supported" state. **Bug:** no graceful degradation; the UI shows an error/empty state without distinguishing "gateway can't serve this" from "request failed."

### B2. `privateKey` is module-scoped and shared across all FileProvider instances `[SRC]`
- `providers/FileProvider.ts:15` — `let privateKey = ''` is **module-level**, not per-instance. Both `PemProvider` and `KeystoreProvider` extend `FileProvider` and read/write the **same** module variable. If both providers are constructed (they are both registered in `index.tsx`), a login via one sets the shared key; `isConnected()` on the other returns true based on that shared key. Logout (`privateKey = ''`) clears it globally. **Impact:** provider instances are not isolated; the "which provider is connected" state is ambiguous. In practice only one is used at a time, but the design is a latent bug (no per-provider key isolation).

### B3. `_getPrivateKey` relogin path can throw after `logout()` returns `[SRC]`
- `FileProvider._getPrivateKey`: if `privateKey` is empty it shows the relogin panel; if the user cancels (`!result.privateKey`) it `await this.logout()` then calls `notInitializedError(action)` which **throws**. But `logout()` sets `privateKey=''` and clears the account; the subsequent throw is fine, yet the function's return type is `Promise<string>` and the throw path is the only exit — meaning **every** failed relogin throws an exception that must be caught by `signTransaction`/`signMessage` callers. `signTransactions` checks `hasPrivateKey` truthiness but `_getPrivateKey` never returns a falsy string on the cancel path — it throws. The `if (!hasPrivateKey)` guard in `signTransactions` is therefore **dead code** (the throw already escaped). Minor, but a real inconsistency.

### B4. `signTransactions` double-signs via both `_signTransactions` and sdk-dapp `signTransactions` wrapper `[SRC]`
- `FileProvider.signTransactions` calls sdk-dapp's `signTransactions({transactions, handleSign: this._signTransactions})`, and `_signTransactions` internally calls `this.signTransaction` per tx. The sdk-dapp wrapper drives the signing UI/session; the custom `handleSign` does the actual crypto. This is correct usage, but the **pre-check** `const hasPrivateKey = await this._getPrivateKey('signTransactions')` triggers a relogin panel *before* the sdk-dapp flow begins — so on an expired session the user is prompted twice in some paths (once by the pre-check, once if the sdk-dapp flow also detects no key). Worth verifying in UX testing.

### B5. `config/index.ts` clobbering makes "active env" fragile `[SRC]`
- `package.json` `copy-*-config` scripts `cp config.<env>.ts → src/config/index.ts` at start/build. The currently-checked-in `src/config/index.ts` is the **devnet** profile (verified: it marks devnet `default:true`). Any `npm run start`/`build` without a preceding copy uses whatever was last copied. Combined with the 7 variants and no guard, running the wrong env is easy. This is a **process bug** (no protection against stale `config/index.ts`), consistent with the fragility already noted in the architecture doc.

### B6. Account slice persists `tokenLogin`/`token` in Redux but blacklists them from storage — split-brain on reload `[SRC]`
- `redux/reducers.ts`: account persist config `blacklist: ['tokenLogin','token']`. So on reload, `tokenLogin`/`token` are **not** restored from storage (they're dropped), while the rest of account state is. If any logic assumes `tokenLogin` survives a reload (e.g. native-auth continuity), it will find it missing after reload and must re-mint. This matches the faucet's defensive re-mint (A3) but is an under-documented persistence asymmetry.

---

## C. Persistence / storage facts (correcting the architecture doc where needed) `[SRC]`

- Wallet redux persist key = **`root`** → browser storage key `persist:root` ✓.
- `account` slice storage: `localStorage` **only if** `VITE_APP_PERSIST==='localStorage'`, else **sessionStorage**; blacklists `tokenLogin`,`token` (see B6).
- `network` slice storage: **always sessionStorage**.
- `hook` slice: **not persisted** (`storageIgnoredSlices=['hook']`).
- sdk-dapp store: `getStorageCallback: () => sessionStorage` (from `index.tsx`), persisted under `sdk-dapp-store`.
- **Net:** on a full browser restart, sessionStorage is cleared → both the wallet network slice and the sdk-dapp store reset to defaults. On a same-session reload, sessionStorage survives. The architecture doc should state this precisely (it currently says network slice → sessionStorage ✓ but doesn't note the account slice's localStorage/sessionStorage switch or the tokenLogin blacklist).

---

## D. What is NOT a bug (checked and correct) `[SRC]`

- gatewayAdapter maps accounts→address, network-config, transactions, and POST transactions→`/transaction/send`; tokens/nfts→null/cancelled — as designed (limited fallback). The *handling* of the cancel is the bug (B1), not the mapping.
- Network switch order (redux→sdk-dapp→native-auth) is intentional per the code comment; the *fragility* it creates is A2, not a logic error.
- `getCollections` lives in `nfts.endpoint.ts` (`/accounts/{a}/roles/collections`) ✓.
- 4 RTK endpoints (tokens, nfts, transactions, faucet) ✓.
- sovereign `deposit` fn, registerToken 0.05 EGLD (`50000000000000000` wei), `registerToken` fn ✓.
- `DrwaTransactionsTracker` uses `useGetFailedTransactionsSessions` + dedup ref + `showDrwaFailureToast` ✓ (returns null; renders nothing).

---

## E. Priority-ordered remediation (for your go/no-go)

| # | Item | Sev | Why |
|---|---|---|---|
| A2 | redux-before-sdk-dapp switch divergence | **High** | root of "ldevnet shows devnet balance" when sdk-dapp fetch fails |
| A5 | no full API on chain-sim networks | **High** | ldevnet/sovereign can't complete native-auth + dashboard without `mx-api-service` |
| B1 | token/NFT cancel error not degraded gracefully | **Medium** | gateway-only networks show generic errors instead of "unsupported" |
| A1 | double `initializeNetwork` per switch | **Medium** | wasted fetches + race window |
| B6 | tokenLogin/token not persisted (reload drops them) | **Medium** | native-auth must re-mint after every reload |
| A3 | faucet defensive re-mint | **Low** | symptom of A2; remove once ordering fixed |
| B2 | module-level shared `privateKey` | **Low** | latent; single-provider use masks it |
| A4 | ldevnet no build profile | **Low** | runtime-only; add `config.ldevnet.ts` if you want build-default |
| B3/B4 | signTransactions pre-check/dead guard, double prompt | **Low** | UX/consistency |
| B5 | config clobbering no guard | **Low** | process risk |

---

## F. The one-sentence verdict

The fork's code **matches the lite-template architecture** it derives from, but the **network-switch ordering (A2) leaves redux and sdk-dapp transiently divergent**, and on gateway-only networks (ldevnet/sovereign) the **missing full API layer (A5) plus the ungraceful token/NFT cancellation (B1)** are the concrete defects behind the observed ldevnet failures — none of which are fixed by more wallet-side patches; they need the ordering hardened and a real `mx-api-service` in front of the chain-simulator.
