/**
 * DEFERRED (§5.1 sign-modal redesign): the v4 `SendModals` auto-confirm flow
 * (SignTransactionsModals + useSignTransactionsWithDevice/Ledger + CustomConfirmScreens)
 * was removed in v5. v5 mounts the dapp-side `SignTransactionsStateManager` panel
 * via `initApp`; this web-wallet signs via its provider and replies to the dapp.
 * Renders nothing until the §5.1 sign flow is rewired to v5.
 */
export const SendModals = () => null;
