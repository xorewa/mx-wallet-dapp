# mx-wallet-dapp + mx-extras-service Upgrade/Implementation Plan

> Read referenced files before each change; re-check `git status` first (2 files already dirty).

**Goal:** Upgrade forked `mx-lite-wallet-dapp` (v2.0.2) + companion `mx-extras-service` (faucet-only)
to serve the Dharitri/NewArc network and grow toward parity with `https://devnet-wallet.multiversx.com/`,
backed by a self-hosted extras-service.

**Stack:** React 18 + Vite 4.4 + Redux Toolkit + `@multiversx/sdk-dapp@4.1.7` (frontend) ·
NestJS 10 monorepo + Redis + Mongo(optional) + reCAPTCHA (backend).

## Verified current state (from source)

| Fact | Value | Source |
|---|---|---|
| dapp version/hash | 2.0.2 / d358a34 | `version.json`, `git log` |
| branch / remote | `NewArc` → `xorewa/mx-wallet-dapp` | `git status -sb` |
| dirty files | `RecoverMnemonics/mnemonicSchema.ts`, `react-google-recaptcha.d.ts` | `git status` |
| sdk-dapp | **4.1.7** (upstream, NOT xSafe's v5 xorewa fork) | `package.json:48` |
| networks | devnet/mainnet/testnet/sovereign | `src/config/sharedNetworks.ts` |
| routes | `/`,`/dashboard`,`/unlock`,`/disclaimer`,`/send`,`/logout`,`/sign`,`/sign-message`,`/sovereign-transfer`,`/issue-token`,`/issue-collection`,`/create-nft`,`/register-token`,`/faucet` + `/hook/*` + CreateRecover | `routeNames.enums.ts`, `routes.tsx` |
| extrasApi calls | `POST {extrasApi}/faucet`, `GET {extrasApi}/faucet/settings` | `sharedConfig.ts:4-5`, `__mocks__/server.ts` |
| extras-service apps | only `apps/faucet` | `apps/` |
| extras endpoints | `POST /faucet` (JwtOrNativeAuthGuard, captcha opt), `GET /faucet/settings` | `faucet.controller.ts` |
| hrp | `'erd'` configurable | `config.yaml:8`, `faucet.service.ts:62` |
| default mnemonic | public MultiversX test mnemonic — dev-only, replace | `config.yaml:10` |

> ⚠️ Prior session's live-bundle extraction and the 6 screenshots are NOT recoverable here
> (not in session DB; no vision/OCR tool). Phase 0 regenerates; Phase 7 waits on screen text.

## Phase 0 — Re-baseline
- 0.1 Re-extract live site: `curl -s https://devnet-wallet.multiversx.com/` → grep JS bundles for
  routes, extras endpoints, auth providers, theme.
- 0.2 Get screenshot content as text (paste descriptions) — I can't read the PNGs.
- 0.3 Decide keep/commit/discard the 2 dirty files before editing.

## Phase 1 — Point wallet at NewArc (config)
- 1.1 `src/config/sharedNetworks.ts`: NewArc `apiAddress`, `extrasApi` (self-hosted), `walletAddress`,
  `sampleAuthenticatedDomains`, `hrp`.
- 1.2 `config.devnet/mainnet/testnet.ts`: default-network selection.
- 1.3 `config.gateway.ts` / `config.placeholder.ts`: replace multiversx extras URLs/placeholders.
- 1.4 `sharedConfig.ts`: new WalletConnect `walletConnectV2ProjectId`; keep `/faucet` paths.
- 1.5 `useSetNativeAuthInterceptors.ts:52`: remove/parameterize hardcoded `extras-api.multiversx.com`.
- **Validate:** `npm run start-devnet` boots, dashboard loads against NewArc.
- **Commit:** `feat(config): point wallet at NewArc + self-hosted extras-api`

## Phase 2 — Branding (screenshot-driven)
- 2.1 Replace `public/*`, `build/multiversx-logo-*.svg`, favicons, `preview.jpg`, `site.webmanifest`, `manifest.json`.
- 2.2 `src/styles/globals.css` + tailwind: colors/font/background.
- 2.3 Strings: `routes.tsx` titles, Home/Unlock/Disclaimer copy, footer links.
- 2.4 Explorer links → your explorer (grep `explorer.multiversx.com`).
- 2.5 Per-screen tweaks after Phase 0.2.
- **Validate:** `grep -ri multiversx src/ public/` empty; visual pass.
- **Commit:** `feat(branding): NewArc/Dugong identity`

## Phase 3 — Auth / login providers
- 3.1 Audit `src/pages/Unlock/components/*` (Keystore, Pem present; confirm Ledger/WC/extension/Opera).
- 3.2 Set provider matrix per screens; `nativeAuth` domains.
- 3.3 Verify `cross-window-provider@3.1.0` hook routes after network switch.
- 3.4 Keep `PemLogin.e2e.ts` / `KeystoreLoginNewWallet.e2e.ts` green.
- **Commit:** `feat(auth): login providers for NewArc`

## Phase 4 — extras-service: productionize faucet
- 4.1 `config/config.yaml`: NewArc `GATEWAY_URL`/`API_URL`/`NETWORK`, `hrp`; **replace mnemonic** (env/secret).
- 4.2 Captcha: bypass for devnet; real secret + `bypass:false` if public.
- 4.3 `faucet.service.ts:229-244`: add nonce resync on send error.
- 4.4 Optional ESDT faucet via `faucetToken`/`faucetTokenAmount`.
- **Validate:** `npm run build:all && start:faucet`; `curl :3000/faucet/settings`; POST with native-auth.
- **Commit:** `chore(faucet): configure for NewArc + nonce resync`

## Phase 5 — extras-service: add parity endpoints (needs Phase 0.1)
- 5.1 Enumerate real extras-api paths from bundle grep (don't guess).
- 5.2 Scaffold module per endpoint (follow `endpoints.module.ts`), controller+service+entity.
- 5.3 `config/schema.yaml` + regenerate types (`npm run generate-types`).
- 5.4 Swagger + e2e in `apps/faucet/test/`.
- **Validate:** response shapes match `src/redux/endpoints/*`.
- **Commit:** `feat(extras): add <endpoint>`

## Phase 6 — SDK/dependency currency (careful)
- 6.1 Record pins (sdk-core 14.0.1, sdk-dapp 4.1.7, sdk-dapp-form 2.0.2, web-wallet-io 2.0.5, cwp 3.1.0).
- 6.2 Upgrade only if a feature/fix requires; one pkg per commit; full route walkthrough after.
- 6.3 Keep vite@4 / ts@5.2 consistent; clean `npm run build`.
- **Commit:** `chore(deps): <pkg> <from>→<to>`

## Phase 7 — Screen-specific parity (blocked on Phase 0.2)
- 7.1 Turn each screen description into a UI task w/ target files under `src/pages/**`.
- 7.2 Implement (TDD for logic).
- 7.3 You confirm visually.
- **Commit:** per-screen `feat(ui): <screen> parity`

## Risks / open questions
1. Prior extraction + screenshots must be re-supplied (Phase 0).
2. Default faucet mnemonic is public — never fund it.
3. Native-auth allowlist hardcodes multiversx.com (Phase 1.5).
4. Wallet on sdk-dapp v4; xSafe's v5 xorewa fork config does NOT transfer.
5. WalletConnect project id is MultiversX's — register your own.
6. Resolve dirty tree before Phase 1.

**Order:** 0 → 1 → 2 → 3 → 4 → (5 ∥ 6) → 7. Commit per phase.
