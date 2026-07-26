/**
 * components get re-exported because it makes the build size smaller
 * and allows testing with Jest (see `moduleNameMapper` in package.json).
 *
 * v5: presentational components are Stencil webcomponents wrapped for React in
 * `@multiversx/sdk-dapp-ui/react` (Mvx*). The v4 login buttons, `<DappProvider>`,
 * wrappers (AuthenticatedRoutesWrapper/AxiosInterceptorContext) and modal/toast
 * components are REMOVED — replaced by v5 managers (UnlockPanelManager / ToastManager /
 * TransactionManager / SignTransactionsStateManager) initialized in `initApp`. See §2A M2.2–M2.4.
 */
export {
  MvxCopyButton as CopyButton,
  MvxFormatAmount as FormatAmount,
  MvxTrim as Trim,
  MvxExplorerLink as ExplorerLink,
  MvxTransactionsTable as TransactionsTable,
  MvxAddressTable as AddressTable,
  MvxPreloader as Loader,
  MvxDataWithExplorerLink as DataWithExplorerLink
} from '@multiversx/sdk-dapp-ui/react';

export { ACCOUNTS_ENDPOINT } from '@multiversx/sdk-dapp/out/apiCalls/endpoints';

// NOTE — removed in v5, handled by managers or rewritten locally (page-rewrite M2.3/M2.4):
//   Login buttons: ExtensionLoginButton / LedgerLoginButton / WalletConnectLoginButton /
//     WebWalletLoginButton / CrossWindowLoginButton / XaliasLoginButton / OperaWalletLoginButton
//     (→ UnlockPanelManager + ProviderFactory)
//   Wrappers: DappProvider (→ initApp), AuthenticatedRoutesWrapper (→ ProtectedRoutes / local guard),
//     AxiosInterceptorContext (→ setAxiosInterceptors)
//   Modals/toasts: NotificationModal / SignTransactionsModals / TransactionsToastList /
//     SignWithDeviceModal / SignWithExtensionModal / SignWithLedgerModal (→ v5 managers)
//   PageState / ModalContainer / TransactionRow — no direct v5 export; rebuilt as local
//     components during the screen work (§5), matching the reference UI.
