# Expert Audit: ARCHITECTURE.md vs. live devnet-wallet.multiversx.com

**Purpose:** independently verify `ARCHITECTURE.md`'s claims against the live site (not trust the prior
document at face value), and audit the fork's readiness for the actual goal — **UI functionality
parity with `devnet-wallet.multiversx.com`** — which is a different, harder bar than the route/API
inventory `ARCHITECTURE.md` already contains.

**Method:** downloaded the live devnet wallet's index page and its main JS bundle directly
(`curl https://devnet-wallet.multiversx.com/` → `assets/index-Cs2dS1OW.js`, 8.1MB) and grepped it for
every host/route/provider claim in `ARCHITECTURE.md` §0. Cross-checked GitHub for a public wallet repo.
Read the fork's actual page components (`Send`, `Dashboard`, `routes.tsx`) and `package.json` scripts
directly. Every finding below is cited with the evidence.

**Explicit limitation (so this isn't fabricated either):** no browser/screenshot tool was used, so this
is a *string/DOM/source-level* audit, not a pixel- or interaction-level visual comparison. Anything
about layout, spacing, animation, or exact visual design is **not** verified here and shouldn't be
assumed. Where I make a UI claim below, it's because the actual field/label/error-string text was
present or absent — that's a fact, not a guess about how it looks.

---

## 1. Verification of `ARCHITECTURE.md` §0 — result: **accurate, not fabricated**

Every checkable claim in §0 (bundle filename, login providers, routes, backend hosts, "no public repo")
matched the live bundle on independent re-fetch:

- Bundle filename `index-Cs2dS1OW.js` — **exact match** to what's currently served.
- All 12 claimed backend hosts (`devnet-api`, `devnet-extras-api`, `devnet-delegation-api`,
  `devnet-id-api`, `devnet-nfts-graph`, `devnet-bridge`, `devnet-governance`, `devnet-snap`,
  `devnet-tools`, `guardians.multiversx.com`, `devnet-explorer`, `internal-api`) — **all present**.
- All ~35 claimed routes (`/dashboard`, `/stake`, `/guardian`, `/multisig`, `/passkeys` evidence, etc.)
  — **all present** in the bundle.
- Claimed providers (Ledger, WalletConnect, MetaMask, Passkey/webauthn, Opera, crossWindow, Keystore,
  xAlias) — **all present**.
- "No public source repo for the live wallet" — confirmed via GitHub API: `multiversx/mx-web-wallet`,
  `web-wallet`, `wallet` all 404. Only `multiversx/mx-lite-wallet-dapp` (the starter this fork derives
  from) and a `mx-deprecated-wallet-prototype` are public.

**Conclusion:** whatever went wrong with Kimi/GLM on other parts of this project, `ARCHITECTURE.md`'s
live-wallet reference section is genuinely verified work, not invented. Don't discard it. The gaps are
elsewhere — see below.

---

## 2. New findings — not in `ARCHITECTURE.md` or `AUDIT_GAPS_BUGS.md`

### 2.1 CRITICAL — production build scripts have a shell race condition (`&` vs `&&`)

`package.json`:
```
"build-devnet":        "npm run copy-devnet-config && npm run build"     ✓ correct
"build-sovereign":     "npm run copy-sovereign-config && npm run build"  ✓ correct
"build-testnet":       "npm run copy-testnet-config & npm run build"     ✗ BUG
"build-mainnet":       "npm run copy-mainnet-config & npm run build"     ✗ BUG
"build-sovereign-msw": "npm run copy-sovereign-test-config & VITE_APP_MSW=true npm run build"  ✗ BUG
"build-placeholder":   "npm run copy-placeholder-config & npm run build" ✗ BUG
```
`&` backgrounds the first command and starts the second **immediately**, without waiting. In
`build-mainnet` and `build-testnet`, that means `npm run build` (`tsc && vite build`) can start reading
`src/config/index.ts` **before** the `cp config.mainnet.ts → index.ts` copy has finished writing it —
a genuine race, not a style nit. Outcome depends on filesystem/process scheduling: on a fast machine the
copy usually wins, but this is exactly the kind of bug that passes in local dev and bites in CI/Docker
(this repo has a `Dockerfile`/`docker-compose.yaml` — containerized builds are more likely to expose the
race than a warm local disk). Worst case: a `build-mainnet` run ships a **stale or devnet/testnet config
baked into a mainnet production build** — wrong `apiAddress`, wrong `walletAddress`, wrong chain ID.

Only `build-devnet` and `build-sovereign` are correct (`&&`). This is a copy-paste inconsistency across
6 near-identical scripts, and it's the single highest-severity item across all three audit documents
now, because it's the one that can silently corrupt a **production** build. Neither `ARCHITECTURE.md`
(§11.4/11.6 mention config clobbering generally) nor `AUDIT_GAPS_BUGS.md` (B5) caught the actual `&`/`&&`
distinction — both describe "no guard against stale config," which is true but misses that 4 of 6
scripts have a literal shell bug, not just an absent guard.
**Fix:** change `&` to `&&` in the four affected scripts. Five-minute fix, disproportionate risk.

### 2.2 Vendor/business dependencies for parity, confirmed by bundle content

- **`Buy` / on-ramp → MoonPay.** `"moonpay"` appears 7× in the live bundle; no Simplex/Transak/Banxa
  strings. Parity on `/buy` needs a **MoonPay merchant/API-key relationship**, not just UI code — this
  is a business-development task, not an engineering one, and it's missing from every prior document's
  "what's needed" list.
- **`WalletConnect` provider needs a `projectId`.** The bundle references WalletConnect host strings and
  `projectId` 26×, consistent with WalletConnect v2's requirement for a registered Cloud project ID.
  Parity on the WalletConnect login provider requires **registering a WalletConnect Cloud project**
  before any code will function end-to-end, independent of how much UI is built.
- These are the kind of "blast radius" items that don't show up in a code/architecture diff at all —
  they're external dependencies that gate whether a feature can work, regardless of dev effort.

### 2.3 The live wallet is code-split; the fork is not

The live bundle's `index.html` references exactly one JS entry (`index-Cs2dS1OW.js`), but that entry
itself dynamically imports at least two further async chunks (`index-CitiXAID.js`, `index-CMFqvsuZ.js`
found as internal dynamic `import()` targets) — i.e., the production wallet lazy-loads parts of its
route tree. The fork's `src/routes/routes.tsx` has **zero** `lazy()` / dynamic `import()` calls — every
route is bundled eagerly into one chunk. This isn't a bug today (the fork is small), but it is a
structural gap the existing docs don't mention: growing the fork toward the ~20 missing live routes
(staking, guardian, multisig, swap, buy, governance, bridge, hub…) **without** adopting route-based code
splitting first will produce an increasingly large single bundle — the opposite direction of what the
production app already does. Worth doing before, not after, the route count grows.

### 2.4 UI-level gap on a page that "already exists" in both apps: Send

Both docs treat `/send` as done/parity in the fork. It is not, at the field level. Bundle microcopy from
the live wallet includes `"Memo"`, `"Specify max value"`, and fee-related strings (`"Priority fee higher
than max fee"`, `"Insufficient EGLD balance"`) suggesting an editable/advanced fee flow. The fork's
actual `SendForm.tsx` (read directly) has exactly two data fields: **Receiver** and **Amount** — no memo
field, no editable gas/data-field, no fee-tier UI. This matters specifically because the stated goal is
UI functionality parity: "Send exists in both" (true at the route level, per `ARCHITECTURE.md` §2) masks
that the live Send screen has meaningfully more UI surface than the fork's. The same caveat likely
applies to other "existing" pages (Dashboard, Sign Message) — this audit only had time to field-check
Send; the same method (compare live bundle microcopy against the actual fork component's rendered
fields) should be applied to every page the fork claims as "done," not just the ones that are route-level
missing.

### 2.5 Low-confidence note, flagged so it isn't over-claimed

The bundle contains some Romanian-language strings (`"Deschide browserul"`, `"Inchide"`) and Ledger
Live–style device-manager error codes (`ManagerFirmwareNotEnoughSpace`, etc.). This is most likely
inherited from a bundled `@ledgerhq` dependency's own translation strings, not evidence that the live
wallet ships real i18n/localization for its own UI. No `i18next`/`react-intl`/`next-i18next` framework
signature was found. Flagged as low-confidence — don't build an i18n system off this without checking
further; it's not a confirmed requirement for parity.

---

## 3. What's missing from `ARCHITECTURE.md` as a *document*, given the actual goal

`ARCHITECTURE.md` is a solid, verified **route/API/backend inventory**. It is not a **UI functionality
spec**, and the stated goal is UI functionality parity. Concretely, it's missing:

1. **Screen-by-screen field/state inventory.** For each existing and missing page: what fields, what
   validation, what empty/error/loading states, what modals. §2.4 above shows this matters even for
   pages already marked "done."
2. **A phased roadmap with effort sizing**, not just a flat list of ~20 missing routes. Some (Sign,
   Dashboard sub-widgets) are UI-only; others (Guardian, Passkey, MetaMask snap) require new backend
   services *and* external vendor/registration dependencies (§2.2) *and* new SDK primitives. The doc
   correctly says "each needs its own backend" (§0.5) but doesn't rank effort or sequence dependencies.
3. **A blast-radius/integration-touch map** for adding a subsystem — i.e., which parts of the *existing*
   architecture change when, say, staking is added: `NetworkType` schema (new fields), a new redux slice,
   new RTK endpoint file(s), new route + nav entry, new SDK factory (`DelegationTransactionsFactory`),
   and a new backend service per network. None of the three docs currently in the repo lay this out as
   a table (added below).
4. **A vendor/business dependency register** — MoonPay, WalletConnect Cloud project, Guardian 2FA
   SMS/email provider, Passkey relying-party domain registration, MetaMask snap store listing. These
   gate feature completion independent of code and are invisible in a source-code-only audit.
5. **Test-coverage plan** for the missing surface. The fork has decent Playwright coverage for what
   exists (`send`, `issueToken`, `issueCollection`, `signMsg`, `sovereignTransfer`) — none of that
   naturally extends to ~20 new routes; that's new test infrastructure, not just new pages.
6. **A bundle/performance note** given §2.3 above — the fork should decide on code-splitting strategy
   before, not after, tripling its route count.

---

## 4. Blast-radius table: touching the fork to close major gaps

| Subsystem | Fork code touched | New backend needed | Vendor/business dependency | Relative size |
|---|---|---|---|---|
| Staking/Delegation | new `NetworkType` fields, new redux slice, new RTK endpoints, new routes, `DelegationTransactionsFactory` | `devnet-delegation-api`-equivalent per network | none | Large |
| Guardian 2FA | account/session model changes, new co-sign step in every tx flow, new routes | Guardian co-signing service (`guardians.multiversx.com`-equivalent) | SMS/email provider for the guardian service | Large, cross-cutting (touches Send/Issue/Sovereign flows, not additive) |
| Multisig | new account model (contract-backed accounts), new routes, new tx-building path | none beyond Chain API | none | Large |
| MetaMask snap | new provider (`providers/`), new login path | snap backend (`devnet-snap`-equivalent) | MetaMask Snaps directory listing/review | Medium-large |
| Passkey/WebAuthn | new provider, browser WebAuthn API integration | passkey backend (credential storage/verification) | Relying-party domain registration | Medium |
| WalletConnect | new provider | none (protocol-level) | **WalletConnect Cloud `projectId`** (§2.2) | Small-medium |
| Buy (on-ramp) | new route + widget | thin proxy or direct integration | **MoonPay merchant account** (§2.2) | Small (code) / gated by vendor |
| Swap / Bridge / Governance | new routes, new tx-building paths | dedicated services each | none known | Medium each |
| Standalone `/tokens` `/transactions` `/nfts` `/receive` | mostly UI — the data already exists via Dashboard widgets; this is presentation, not new plumbing | none — reuses existing RTK endpoints | none | Small |
| Route-based code splitting (§2.3) | `routes.tsx` → `React.lazy` + `Suspense` per route | none | none | Small, do early |
| Build script race (§2.1) | `package.json` 4-line fix | none | none | Trivial, do now |

---

## 5. Priority recommendations

1. **Fix the build-script race today** (§2.1) — five minutes, protects every future mainnet build.
2. **Re-scope "done" pages.** Before adding new routes, do a field-level pass on the pages already
   marked complete (Send, Dashboard, Sign Message) against live bundle microcopy, the way §2.4 did for
   Send. Cheap to do, and it's exactly the kind of gap that makes "parity" claims look done when they
   aren't.
3. **Adopt route-based lazy loading now**, while the route count is still small (§2.3) — much cheaper
   than retrofitting it after ~20 more routes exist.
4. **Start the vendor dependency register in parallel with engineering work** (§2.2, §4) — a MoonPay
   agreement or WalletConnect Cloud registration can take longer than the code that depends on it, so
   these should start now, not after the UI is built and blocked on them.
5. **Sequence the remaining build-out by the blast-radius table (§4)**, cheapest/most isolated first:
   the standalone `/tokens`/`/transactions`/`/nfts`/`/receive` pages are presentation-only reuses of
   data the fork already fetches — likely the fastest real progress toward "looks and works like the
   live wallet," before tackling Guardian/Multisig/Passkey, which are structurally larger and touch
   every existing transaction flow.
