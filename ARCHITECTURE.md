# mx-wallet-dapp — Architecture (the xorewa fork, DRWA layer on top)

**What this repo is:** `xorewa/mx-wallet-dapp` — a fork of the `multiversx/mx-lite-wallet-dapp` **starter template**, migrated to sdk-dapp v5.6.23 / sdk-core 15.4.1, with a 5th network (ldevnet) and the DRWA regulated-asset layer added.

**What it is NOT:** it is not the live `*.wallet.multiversx.com` production wallet. That live app is the **full MultiversX Web Wallet** (staking, swap, on-ramp, Guardian 2FA, multisig, and ~11 login providers incl. MetaMask-snap and Passkey) built on sdk-dapp v5 — a larger, separate application with **no public source repo**. The `mx-lite-wallet-dapp` template this fork derives from is only a minimal starter; it shares the *SDK and the multi-network profile pattern* with the live wallet, not the full feature set. See §0 below for the live wallet's verified surface.

This document describes **this fork's actual source**. Deltas from the lite template (SDK v5, ldevnet, DRWA) are called out.

---

## 0. Live `devnet-wallet.multiversx.com` reference (cache-bypassed, verified)

Context for the fork: what the **production** MultiversX Web Wallet actually contains, so the fork's scope and its growth targets are explicit. Extracted from the live devnet bundle (`index-Cs2dS1OW.js`, cache-disabled). `[LIVE]` = string/route/host match in the bundle.

### 0.1 Login providers (live)
The live wallet supports these provider methods `[LIVE]` (keyword presence in bundle):
**extension, Ledger, WalletConnect, MetaMask (via snap), Passkey (WebAuthn), Opera, crossWindow, webWallet, Keystore, PEM, xAlias.** That is a superset of the lite template's providers — notably **MetaMask (snap)** and **Passkey** are production-only, and are **not** in this fork.

### 0.2 Route surface (live, superset of fork)
`[LIVE]` top-level routes present in the live bundle: `/dashboard`, `/send`, `/receive`, `/tokens`, `/transactions`, `/nfts`, `/sign-message`, `/sign`, `/buy`, `/swap`, `/stake`, `/staking`, `/staking-provider`, `/stake-pool`, `/legacy-delegation`, `/validate`, `/hub`, `/multisig`, `/multisig/choose-account`, `/multisig/connect-contract`, `/guardian`, `/guardian-register`, `/guardian-restriction`, `/issue-token`, `/issue-nft/choose-collection`, `/issue-nft/create-collection`, `/issue-nft/create-nft`, `/issue-nft/set-roles`, `/faucet`, `/recover`, `/create`, `/settings`, `/connect-dapp`, `/custom-network`, `/network-switch-notification`, `/hook/*`, `/unlock`, `/logout`, `/not-found`.

**The fork (lite template) has only:** `/dashboard`, `/send`, `/sign-message`, `/sovereign-transfer`, `/issue-token`, `/issue-collection`, `/create-nft`, `/register-token`, `/faucet`, `/unlock`, `/logout`, `/disclaimer`, `/hook/*`. Everything else above is **production functionality the fork does not have**: standalone `/tokens`, `/transactions`, `/nfts`, `/receive` pages; staking/delegation; swap; buy; Guardian; multisig; hub; recover; settings; custom-network.

### 0.3 Backend service hosts (live devnet)
`[LIVE]` hosts the live devnet wallet calls (a **suite**, not one API):

| Host | Role |
|---|---|
| `devnet-api.multiversx.com` | indexed chain API (accounts, tokens, nfts, transactions) |
| `devnet-extras-api.multiversx.com` | faucet / auxiliary |
| `devnet-delegation-api.multiversx.com` | staking/delegation positions & providers |
| `devnet-id-api.multiversx.com` | identity / account metadata |
| `devnet-nfts-graph.multiversx.com` | NFT GraphQL index |
| `devnet-bridge.multiversx.com` | bridge service |
| `devnet-governance.multiversx.com` | on-chain governance |
| `devnet-snap.multiversx.com` | MetaMask snap backend |
| `devnet-tools.multiversx.com` / `devnet-old-tools...` | tools (incl. guardian 2FA) |
| `guardians.multiversx.com` | Guardian 2FA service |
| `devnet-explorer.multiversx.com` | explorer |
| `assets/cdn/buy/misc/help/docs.multiversx.com` | static assets, on-ramp, misc |
| `internal-api.multiversx.com` | active app-profile API (distinct from the SDK default `api.multiversx.com`) |

**Endpoint model nuance (from ChatGPT audit, verified):** the bundle contains both the general SDK Mainnet config (`api.multiversx.com`) and an **active app profile** using `internal-api.multiversx.com`. A live document must distinguish the SDK default from the deployed app profile; this fork's doc (below) maps only the fork's own `apiAddress`/`extrasApi` fields.

### 0.4 Production subsystems (live, absent from fork)
`[LIVE]` keyword evidence: staking/delegation (445), **Guardian 2FA** (1611, `guardianSignature`), **multisig** (452), **Passkey** (228, `webauthn`), **MetaMask snap** (65), swap (308), bridge (26), governance (114), nfts-graph (50), buy/on-ramp (90). Endpoint paths present: `/guardian/*`, `/passkeys/*`, `/transaction/cost`, `/quotes/`, `/subscriptions`, `/stake-pool`, `/connect-dapp`, `/login/access-token-generate`.

### 0.5 What this means for the fork
- The fork is a **minimal wallet** (lite template). It is correct for send/issue/sovereign/faucet, but it is **not** feature-parity with production.
- If the fork must grow toward production, the additions are: staking (Delegation API + `DelegationTransactionsFactory`), Guardian 2FA (guardian service + co-sign), multisig, MetaMask snap, Passkey, swap, bridge, governance — each with its own backing service from §0.3.
- Every one of those subsystems needs its **own backend service** per network; none are served by a bare chain-simulator. This is the same "full API layer per network" invariant that gates the fork's ldevnet work.

---

## 1. Multi-environment model (the upstream pattern)

One codebase serves **all networks**. Each deployment is the same app built with a different `config.<env>.ts`.

- **`src/config/sharedNetworks.ts`** declares every network once. Upstream ships 4: **devnet, mainnet, testnet, sovereign**. The fork adds a 5th: **ldevnet**.
- Each network entry (`NetworkType`) carries everything the app needs to talk to that chain:
  `id, name, apiAddress, gatewayUrl, extrasApi, walletAddress, sampleAuthenticatedDomains, sovereignContractAddress, explorerAddress?, websocketUrl?, WEGLDid?, hrp?, faucet?, hasSovereignTransfer?, hasRegisterToken?, drwaRegistryAddress?, mrvRegistryAddress?, default`.
- **`config.<env>.ts`** (devnet / testnet / mainnet / sovereign / sovereign-test / gateway / placeholder) picks ONE network and marks it `default: true`, then re-exports `sharedConfig`. The `copy-*-config` npm scripts copy the chosen variant over `src/config/index.ts` before build/start.

**This fork's network profiles (`sharedNetworks.ts`, actual current values):**

| Network | walletAddress | apiAddress | extrasApi |
|---|---|---|---|
| devnet | `devnet-wallet.multiversx.com` | `devnet-api.multiversx.com` | `http://localhost:3031` (local extras) |
| testnet | `testnet-wallet.multiversx.com` | `testnet-api.multiversx.com` | `testnet-extras-api.multiversx.com` |
| mainnet | `wallet.multiversx.com` | `api.multiversx.com` | `extras-api.multiversx.com` |
| sovereign | `localhost:3000` (self-hosted) | `localhost:3002` | `localhost:3001` |
| **ldevnet (fork-added)** | `localhost:3000` | trycloudflare (bare chainsim) | `localhost:3029` |

Note: devnet points at the public MultiversX chain API but a **local extras service** (`localhost:3031`) for the faucet. **ldevnet** is a runtime network only — it has no `config.ldevnet.ts` / copy-script, so it is not a first-class build-default profile.

So a deployment is this app built with a given `config.<env>.ts` (that network marked `default`). Switching networks in the UI (`NetworkSwitcher`) changes `activeNetwork` at runtime without a rebuild.

## 2. Application layering (upstream pattern)

```
index.tsx            boot: read active network, configure SDK, render <App/>
  └─ App.tsx         Router → redux Provider + PersistGate → AxiosInterceptor → Layout + Routes + Utilities
       ├─ config/      sharedNetworks + config.<env> → networks[]; sharedConfig (timeouts, endpoints)
       ├─ redux/       wallet store (network, account, hook slices) + RTK Query rootApi + endpoints
       ├─ lib/sdk*/    thin re-export barrels → the ONLY path from app to the MultiversX SDK
       ├─ providers/   login/signing providers (PEM/Keystore files)
       ├─ components/  Layout, NetworkSwitcher, AxiosInterceptor, Utilities, shared UI
       ├─ pages/       Dashboard, Send, SignMessage, Unlock, CreateRecover, Faucet, Issue*, Hooks
       ├─ hooks/       useSendTransactions, useSignWithRedirect, useLogout, token helpers
       └─ utils/       api helpers (getBaseURL/getExtrasApi/getCurrentNetwork), gatewayAdapter
```

**Route map (`src/routes/routes.tsx` + `localConstants/routes/routeNames.enums.ts`, verified):**
- Public: `/` (Home), `/unlock`, `/disclaimer`, `/logout`.
- Authenticated: `/dashboard`, `/send`, `/sign-message`, `/sovereign-transfer`, `/issue-token`, `/issue-collection`, `/create-nft`, `/register-token`, `/faucet`.
- Hook routes (cross-window dApp): `/hook/login`, `/hook/sign` (→ `SignHook`), `/hook/sign-message` (→ `SignMessageHook`), `/hook/logout`.
- The enum also defines `/sign` (`RouteNamesEnum.sign`) but the transaction-signing UI is reached via the **hook** flow, not a standalone `/sign` page.
- The fork has **no** `/transactions`, `/tokens`, or `/receive` pages (unlike the live full wallet) — tokens/NFTs/transactions are **widgets on `/dashboard`**, not separate routes.

## 3. State: wallet redux + SDK store

Two stores exist side by side; the app keeps them in sync on network switch.

- **Wallet redux** (`redux/`, persisted to `persist:root`, network slice → sessionStorage): `network.activeNetwork` drives **RTK Query endpoints**, the **faucet**, and **feature gating** (`faucet`, `hasSovereignTransfer`, `hasRegisterToken`).
- **SDK store** (sdk-dapp): holds chain id, egldLabel, decimals, and the **account (balance/nonce)**; drives the Dashboard account widget, tx building, and signing.

Helpers `getCurrentNetwork()` / `getBaseURL()` / `getExtrasApi()` (`utils/api/`) read the wallet redux `activeNetwork`. SDK reads (`useGetAccountInfo`, `useGetNetworkConfig`) read the SDK store.

> Upstream (sdk-dapp v4) wires the SDK store through a `<DappProvider>` component; the fork (sdk-dapp v5) initializes it via `initApp()` and keeps a separate zustand store. Either way, the **application** keeps network selection in wallet redux and account/chain data in the SDK store — same pattern, different SDK mechanics.

## 4. Boot (`index.tsx`)

1. `getCurrentNetwork()` → active network (rehydrated, else the `default:true` one).
2. Configure the SDK with that network + native-auth + the file-login providers (PEM, Keystore).
3. Initialize the SDK, then render `<App/>`.
4. Side-effect import of `utils/adapter/gatewayAdapter` installs axios interceptors.

## 5. Request adaptation

- **Native-auth interceptor** (`components/AxiosInterceptor/`): attaches `Authorization: Bearer <nativeAuthToken>` to requests against the extras-api / known hosts. **Fork delta:** the allowed-host check includes the configured `activeNetwork.extrasApi` host (so a local extras service like `localhost:3031`/`3029` gets the header too), in addition to the upstream `extras-api.multiversx.com` / `api.xportal.com` / `tools.multiversx.com`.
- **gatewayAdapter** (`utils/adapter/gatewayAdapter/`): when the active network sets `gatewayUrl`, axios interceptors rewrite a **limited subset** of API-shaped requests to gateway/proxy endpoints — account lookup, network config, transaction retrieval, and transaction send. **Token and NFT requests are mapped to `null` and cancelled**, not answered from the gateway. So a gateway-only network (bare chain-simulator) supports balance + tx but **not** token/NFT lists — full dashboard needs a real API.

## 6. Network switching (`components/NetworkSwitcher/`) — actual code sequence

Verified from `NetworkSwitcher.tsx` + `useRefreshNativeAuthTokenForNetwork.ts`:

1. `NetworkSwitcher.handleNetworkSwitch` → `initializeNetwork({...selectedNetwork})` → returns `apiAddress` (1st sdk-dapp init).
2. `useRefreshNativeAuthTokenForNetwork(...)`:
   a. `dispatch(changeNetwork(foundNetwork))` → **wallet redux first** (so balance/explorer/RTK endpoints switch immediately);
   b. `initializeNetwork({customNetworkConfig: foundNetwork})` → sdk-dapp store (**2nd init**);
   c. `setNativeAuthConfig` +, if logged in, `refreshNativeAuthTokenLogin` → `setNativeAuthTokenInterceptors` (native-auth **after** the redux update).
3. `refreshAccount()` → refetch balance from the new chain's apiAddress.

So `initializeNetwork` runs **twice**, and the redux `changeNetwork` is dispatched **before** the native-auth refresh. Order matters: SDK store and wallet redux must both hold the new apiAddress before account/list refetches.

## 7. Features (upstream set, verified)

Unlock (file login), Create/Recover wallet, Dashboard (Account + Tokens/NFTs/Transactions), Send (EGLD/ESDT/NFT), Sign Message, Faucet, cross-window Hooks (xPortal/iframe login/sign/logout), Logout.
Sovereign-enabled builds add: **Sovereign Transfer** (`SmartContractTransactionsFactory` fn=`deposit`), **Register Token** (fn=`registerToken`, 0.05 EGLD), **Issue Token / Collection / NFT** — all gated by `activeNetwork.hasSovereignTransfer` / `hasRegisterToken`.

---

## 8. DRWA layer (our own development, on top of the upstream base)

DRWA = regulated-asset (real-world-asset) compliance, added by this fork. It does not change the upstream architecture; it plugs into it.

- **Token policy model** (`types/send.types.ts`): a token may carry `drwa: { regulated: boolean, globalPause: boolean }` (returned by the API in token metadata).
- **Send guard** (`pages/Send/helpers/getDrwaSendState.ts` + `hooks/useDrwaTokenCheck.ts`): if the selected token is DRWA and `globalPause`, the send is **blocked** with a compliance notice; otherwise a "regulated token, may be denied on-chain" notice is shown.
- **Failure surfacing** (`components/Utilities/components/DrwaTransactionsTracker.tsx` + `helpers/drwaFailure.ts`): uses sdk-dapp `useGetFailedTransactionsSessions()`; for each failed session (deduped via a ref) it calls `showDrwaFailureToast(sessionId, errorMessage)`, normalizing the error against **14 known denial codes** (KYC_REQUIRED, AML_BLOCKED, JURISDICTION_BLOCKED, INVESTOR_CLASS_BLOCKED, TOKEN_PAUSED, TRANSFER_LOCKED, RECEIVE_LOCKED, AUDITOR_REQUIRED, ASSET_EXPIRED, TRAVEL_RULE_REQUIRED, SANCTIONS_MATCH, WIND_DOWN_ACTIVE, COMPLIANCE_STATE_MISSING, POLICY_NOT_SYNCED).
- **Registry addresses** (`NetworkType.drwaRegistryAddress`, `mrvRegistryAddress`): per-network DRWA registry contract addresses.
- **Networks**: DRWA is exercised on the sovereign + ldevnet networks (and any network whose API returns `token.drwa.*`).

---

## 8.5. Per-feature flows + backend dependencies (repos/services needed)

Every feature is traced below: the step-by-step flow, the SDK transaction builder it uses, and the **backend service each network call hits**. Backend services map to repos:

| Service | Repo | Role | Endpoint prefix used by wallet |
|---|---|---|---|
| **Chain API** | `multiversx/mx-api-service` | accounts, tokens, nfts, transactions, blocks, `/dapp/config` | `apiAddress` |
| **Gateway/Proxy** | `multiversx/mx-chain-proxy-go` (or chain-simulator `--server-port`) | tx broadcast, `/network/config`, raw account | `gatewayUrl` |
| **Extras API** | `xorewa/mx-extras-service` (faucet app) | faucet settings + funds, native-auth protected | `extrasApi` |
| **Explorer** | `multiversx/mx-explorer-dapp` | "Open in Explorer" links | `explorerAddress` |
| **Websocket** | chain-simulator / API notifier | Dashboard refresh trigger | `websocketUrl` |
| **SDK** | `xorewa` forks: sdk-core 15.4.1, sdk-dapp 5.6.23 | tx building, signing, store | (npm) |

> On devnet/testnet/mainnet, `apiAddress` points at MultiversX-hosted `mx-api-service` (full REST + CORS). On sovereign/ldevnet, `gatewayUrl` points at a chain-simulator and the **gatewayAdapter** rewrites API calls → gateway endpoints (see §5). This is why sovereign/ldevnet features are limited to what the gateway serves unless a full `mx-api-service` is run.

### RTK endpoints (the 4 redux endpoints, exact URLs — verified)

The wallet's RTK Query root API (`src/redux/endpoints/`) has exactly **4** endpoint files. All reads use `getBaseURL()` = redux `activeNetwork.apiAddress`; faucet uses `getExtrasApi()` = `activeNetwork.extrasApi`:

| Endpoint file | Query/mutation | URL (relative to baseURL) |
|---|---|---|
| `tokens.endpoint.ts` | `getTokens` | `GET {apiAddress}/accounts/{address}/tokens?size=5000&includeMetaESDT=true` |
| `nfts.endpoint.ts` | `getNfts` | `GET {apiAddress}/accounts/{address}/nfts` |
| `nfts.endpoint.ts` | `getCollections` | `GET {apiAddress}/accounts/{address}/roles/collections` |
| `transactions.endpoint.ts` | `getTransactions` | `GET {apiAddress}/accounts/{address}/transactions` |
| `faucet.endpoint.ts` | `getFaucetSettings` | `GET {extrasApi}/faucet/settings` |
| `faucet.endpoint.ts` | `requestFunds` | `POST {extrasApi}/faucet` (native-auth Bearer) |

`getCollections` lives in `nfts.endpoint.ts` (there is no separate collections endpoint file). `faucetEndpoint='/faucet'`, `faucetSettingEndpoint='/faucet/settings'` (`sharedConfig.ts`).

### Unlock / Login (PEM & Keystore)
Flow: `Unlock` → `UnlockPanelManager.init({loginHandler})` → provider `login()` → login panel (transient React root) → parse file → `accessWallet` (keystore: `UserWallet.decryptMnemonic/decryptSecretKey`; pem: `parsePem`) → `setProviderPrivateKey` → optional native-auth token sign (`{address}{token}{}` message) → `useUnlockRedirect` → Dashboard.
Deps: sdk-core (`UserWallet`, `UserSigner`, `Mnemonic`), sdk-dapp (`UnlockPanelManager`, native-auth). **No chain read needed to unlock** (address derived locally); native-auth token needs a block hash → **Chain API `/dapp/config` + blocks** on the active network.

### Create / Recover wallet
Flow: `CreateRecover` → disclaimer → `generateMnemonic` (`Mnemonic.generate`) → quiz → password → `UserWallet` encrypt → download keystore; Recover: mnemonic → `getKeysFromMnemonic` derive.
Deps: sdk-core (`Mnemonic`, `UserWallet`, `UserSecretKey`). **Purely local — no backend.**

### Dashboard (Account + Tokens + NFTs + Transactions)
Flow: mount → `refreshAccount()` (live GET `{apiAddress}/accounts/{address}?withGuardianInfo=true` → SDK store) → `websocketEvent` re-triggers refresh. Widgets fire RTK queries.
Deps per widget (all via `getBaseURL()` = redux apiAddress → **Chain API**):
- **Account balance** — SDK store (`{apiAddress}/accounts/{address}`). Balance is a live fetch.
- **Tokens** — `GET {apiAddress}/accounts/{address}/tokens?includeMetaESDT=true`.
- **NFTs** — `GET {apiAddress}/accounts/{address}/nfts`; thumbnails from `nft.media[].thumbnailUrl` (served by the API's media cache — **needs full mx-api-service, not a bare chain-sim**).
- **Transactions** — `GET {apiAddress}/accounts/{address}/transactions` (via `getTransactions`).
- **Explorer link** — `{explorerAddress}/accounts/{address}` → **Explorer app**.
- **Websocket** — `websocketUrl` → notifier for live refresh.

### Send (EGLD / ESDT / NFT)
Flow: `useSendForm` (formik) → DRWA guard (`getDrwaSendState` blocks global-paused) → build data field (`computeTokenDataField` / `computeNftDataField`) → `calculateGasLimit` → `prepareTransaction` → `useSendTransactions` → `getAccountProvider().signTransactions` (FileProvider `UserSigner`) → `TransactionManager.send` → **broadcast** → `TransactionManager.track` (status polling).
Deps: sdk-core (`Transaction`, factories), sdk-dapp-form (`prepareTransaction`, gas calc), sdk-dapp (`TransactionManager`, `useGetAccountInfo` for nonce).
Backend: nonce from account (**Chain API/gateway**); **broadcast → `{gatewayUrl or apiAddress}/transaction/send`** (gateway on sovereign/ldevnet via gatewayAdapter); status tracking → transactions endpoint.
DRWA: reads `token.drwa.*` from token metadata (**Chain API must return it**).

### Sign Message
Flow: `SignMessage` → `provider.signMessage(Message)` (FileProvider `UserSigner` + `MessageComputer`) → optional cross-window reply.
Deps: sdk-core (`Message`, `MessageComputer`), sdk-dapp. **Local — no backend** (unless replying to a hook).

### Issue Token (ESDT)
Flow: `useIssueTokenForm` → `TokenManagementTransactionsFactory.createTransactionForIssuingFungible(...)` → sign → broadcast.
Deps: sdk-core (`TokenManagementTransactionsFactory`, `TransactionsFactoryConfig{chainID}`).
Backend: chainId from SDK store; broadcast → **gateway/API**; result visible via tokens endpoint.

### Issue Collection (NFT/SFT/MetaESDT)
Flow: `useIssueCollectionForm` → `createTransactionForIssuingNonFungible` / `...SemiFungible` / `...RegisteringMetaESDT` → sign → broadcast.
Deps: sdk-core (`TokenManagementTransactionsFactory`). Backend: same as Issue Token; collections listed via `getCollections` (**Chain API** `/accounts/{address}/roles/collections`).

### Issue / Create NFT
Flow: `useIssueNftForm` → pick a collection (`useGetCollectionsQuery`) → `TokenManagementTransactionsFactory.createTransactionForCreatingNFT(...)` → sign → broadcast.
Deps: sdk-core. Backend: collections list (**Chain API**), broadcast, NFT appears via nfts endpoint (+ media).

### Sovereign Transfer
Flow: gated by `hasSovereignTransfer` → `useSovereignTransferForm` → `getSovereignTransferTransaction` → `SmartContractTransactionsFactory.createTransactionForExecute({ contract: values.contract, function: 'deposit', tokenTransfers })` → sign → broadcast to the sovereign contract.
Deps: sdk-core (`SmartContractTransactionsFactory`, `TokenTransfer`, `AddressValue`).
Backend: sovereign contract address; broadcast → **sovereign gateway**; DRWA/compliance enforced on-chain.

### Register Token (sovereign)
Flow: gated by `hasRegisterToken` → `useRegisterTokenForm`/`useRegisterTokenOptions` (lists user's tokens/collections with a prefix) → `getRegisterTokenTransaction` → `SmartContractTransactionsFactory.createTransactionForExecute({ function: 'registerToken', args:[identifier,type,name,ticker,decimals], tokenTransfers:[0.05 EGLD] })` → sign → broadcast.
Deps: sdk-core. Backend: tokens/collections list (**Chain API**), broadcast → sovereign chain, 0.05 EGLD fee.

### Faucet
Flow: gated by `faucet` flag → `useGetFaucetSettingsQuery` → `useRequestFundsMutation`. Before POST, re-mints native-auth (`refreshNativeAuthTokenLogin`) and sets the interceptor so the call is authenticated (a stale/null token → 403). Handles 429 cooldown.
Deps: RTK (`getFaucetSettings`, `requestFunds`), native-auth interceptor, reCAPTCHA (or bypass).
Backend: **Extras API** (`getExtrasApi()`): `GET {extrasApi}/faucet/settings`, `POST {extrasApi}/faucet` — native-auth protected. Native-auth mint needs **Chain API** blocks. → repo `mx-extras-service`.

### Hooks (cross-window: xPortal / iframe)
Flow: `/hook/login|sign|sign-message|logout` → `PostMessageListener` window-message handshake → `LoginHook`/`SignHook`/`SignMessageHook` → `useSignWithRedirect` validates sender (`getAccountFromApi`) → sign → reply to opener.
Deps: sdk-web-wallet-cross-window-provider, sdk-js-web-wallet-io, sdk-dapp.
Backend: `getAccountFromApi({baseURL: apiAddress})` (**Chain API**) for sender validation.

### Logout
Flow: `provider.logout()` → `logoutAction` → clear local+session storage → reply to opener (if hook) → `/unlock`. **Local.**

### Feature → required backend (quick matrix)

| Feature | Chain API | Gateway | Extras API | Explorer | Websocket | DRWA metadata |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Unlock (native-auth) | ✔ (blocks) | | | | | |
| Create/Recover | | | | | | |
| Dashboard balance | ✔ | (via adapter) | | ✔ | ✔ | |
| Tokens/NFTs/Txs lists | ✔ | | | | | ✔ (tokens) |
| Send | ✔ (nonce) | ✔ (broadcast) | | | | ✔ (guard) |
| Sign Message | | | | | | |
| Issue Token/Collection/NFT | ✔ (chainId, lists) | ✔ (broadcast) | | | | |
| Sovereign Transfer | ✔ | ✔ (broadcast) | | | | ✔ (on-chain) |
| Register Token | ✔ (lists) | ✔ (broadcast) | | | | |
| Faucet | ✔ (native-auth) | | ✔ | | | |
| Hooks | ✔ (validate) | | | | | |

> **Why sovereign/ldevnet need `mx-api-service`:** without it, only the **Gateway** column works (via the gatewayAdapter). Token/NFT/transaction **lists**, **NFT media**, **DRWA token metadata**, and full native-auth block data all require the **Chain API** column — i.e. a running `mx-api-service` for that network.

### Backend repo → confidence (verified)

Repo existence checked against `github.com/<org>/<repo>` (HTTP 200 = exists). The **role** each plays is read from this fork's source; the **repo identity** for xorewa forks is your deployment fact.

| Service | Repo | Exists (verified) | Confidence |
|---|---|---|---|
| Chain API (indexed) | `multiversx/mx-api-service` | ✓ 200 | known |
| Gateway/Proxy | `multiversx/mx-chain-proxy-go` | ✓ 200 | known |
| Chain simulator (ldevnet/sovereign) | `multiversx/mx-chain-simulator-go` | ✓ 200 | known |
| Chain node | `multiversx/mx-chain-go` | ✓ 200 | known |
| NestJS building blocks (api/extras) | `multiversx/mx-sdk-nestjs` | ✓ 200 | known |
| Explorer | `multiversx/mx-explorer-dapp` | ✓ 200 | known |
| Extras API (faucet) | `xorewa/mx-extras-service` | your fork — verify locally | deployment |

> The upstream extras service repo name is **not** asserted here (only the xorewa fork you run). `mx-extras-service` under `xorewa` is your own deployment — confirm the exact repo/remote before relying on it.

### Feature → endpoint → SDK primitive (verified from this fork's source)

| Feature | Route | Backend call(s) | sdk-core primitives (grep-verified) | sdk-dapp v5 |
|---|---|---|---|---|
| **Unlock/login** | `/unlock` | `/dapp/config`, blocks (native-auth) | `UserWallet`, `UserSecretKey`, `UserSigner`, `Mnemonic`, `MessageComputer`, `TransactionComputer` | `UnlockPanelManager`, `nativeAuth`, store |
| **Create/Recover** | nested | none (local) | `Mnemonic`, `UserWallet`, `UserSecretKey` | — |
| **Dashboard** | `/dashboard` | `/accounts/{a}`, `/accounts/{a}/tokens`, `/nfts`, `/transactions` | `Address` | `useGetAccountInfo`, `useGetNetworkConfig`, `getTransactions` |
| **Send** | `/send` | `/accounts/{a}` (nonce), `/transaction/send` (broadcast) | `Address`, `Transaction` (+ data-field/gas helpers from sdk-dapp-form) | `signTransactions`, `TransactionManager` |
| **Sign Message** | `/sign-message` | — (unless hook reply) | `Message`, `MessageComputer`, `UserSigner` | `signMessage` |
| **Issue Token** | `/issue-token` | `/transaction/send` | `TokenManagementTransactionsFactory`, `TransactionsFactoryConfig`, `Address`, `Transaction` | `signTransactions` |
| **Issue Collection** | `/issue-collection` | `/transaction/send` | `TokenManagementTransactionsFactory`, `TransactionsFactoryConfig` | `signTransactions` |
| **Issue/Create NFT** | `/create-nft` | `/accounts/{a}/roles/collections`, `/transaction/send` | `TokenManagementTransactionsFactory` | `signTransactions` |
| **Sovereign Transfer** | `/sovereign-transfer` | `/transaction/send` (sovereign gw) | `SmartContractTransactionsFactory`, `TokenTransfer`, `AddressValue`, `TransactionsFactoryConfig` | `signTransactions` |
| **Register Token** | `/register-token` | `/accounts/{a}/tokens`,`/collections`, `/transaction/send` | `SmartContractTransactionsFactory`, `TokenTransfer`, `TransactionsFactoryConfig` | `signTransactions` |
| **Faucet** | `/faucet` | `{extras}/faucet/settings`, `{extras}/faucet` (native-auth) | — | RTK + `nativeAuth` |
| **Hooks** | `/hook/*` | `/accounts/{a}` (sender validation) | `Transaction`, `Address` | cross-window provider, `signTransactions` |
| **Logout** | `/logout` | — (local) | — | `logout` |

> Primitives column is **grep-verified against this fork's source** (the imports each feature module actually uses), not assumed. Data-field building (`computeTokenDataField`/`computeNftDataField`), `prepareTransaction`, and gas calc come from `sdk-dapp-form`; `TransactionManager`/`signTransactions`/store from `sdk-dapp`.

---

## 9. SDK generation note (accuracy, not a different app architecture)

- Upstream `mx-lite-wallet-dapp` pins **sdk-dapp 4.1.7 / sdk-core 14.0.1** (Redux-based SDK, `<DappProvider>`).
- This fork is migrated to **sdk-dapp 5.6.23 / sdk-core 15.4.1** (zustand-based SDK, `initApp` + `UnlockPanelManager` + `customProviders`), via local tarballs in `../.local-pkgs`.

This changes **SDK plumbing** (how the SDK store is created, how the login panel is rendered, how PEM/Keystore are registered as providers), **not** the multi-environment application architecture in §1–§7. The fork's PEM/Keystore login was re-implemented as sdk-dapp v5 `customProviders` (`src/providers/`), replacing upstream's in-app login modals.

## 10. Dependencies (fork)

- **SDK (local tarballs):** sdk-core 15.4.1, sdk-dapp 5.6.23. **SDK (registry `latest`):** sdk-dapp-form, sdk-dapp-ui, sdk-dapp-utils, sdk-js-web-wallet-io, sdk-web-wallet-cross-window-provider.
- **State/data:** @reduxjs/toolkit 1.9.1, react-redux 8.0.5, redux-persist 6.0.0, reselect 5.1.1, axios 1.10.0, bignumber.js 9.0.2, qs.
- **UI:** react 18.2, react-router-dom 6.16, formik 2.4.6 + yup 1.4.0, react-select, react-qr-code, react-google-recaptcha, react-draggable-tags, classnames, file-saver, lodash, fortawesome.
- **Build/test:** vite 4.4.9 (+react/basic-ssl/node-polyfills/svgr/tsconfig-paths), typescript 5.2.2, tailwind 3.3.3, jest 29.7 + puppeteer 22.11 + playwright 1.49 + msw 2.3.1, eslint 8.50 + prettier 3.0.3.
- **Env:** node v24.16.0, pnpm, vite HTTPS :3000, `VITE_APP_PERSIST`, `VITE_APP_MSW`, `PORT`.

## 11. Known fragility points
1. Wallet-redux vs SDK-store sync on network switch (must update both, in order).
2. vite prebundle staleness after SDK fork repack (`rm -rf node_modules/.vite`).
3. chain-simulator (ldevnet/sovereign) is not a full API — no CORS, gateway-only endpoints; needs a real API layer for wallet reads.
4. `config/index.ts` is clobbered by `copy-*-config` each build (active env = last copied).
5. module-level provider `privateKey` is in-memory only (cleared on reload → relogin).
6. Seven config variants — easy to run the wrong env.
7. DRWA gating silently no-ops if the API omits `token.drwa.*`.
8. SDK v4↔v5: don't port upstream v4 login/DappProvider patterns into the v5 fork.
