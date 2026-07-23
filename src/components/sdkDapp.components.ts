/**
 * components get re-exported because it makes the build size smaller
 * and allows testing with Jest (see `moduleNameMapper` in package.json)
 *
 * NOTE: sdk-dapp v5 removed the entire `@multiversx/sdk-dapp/UI/*` and
 * `@multiversx/sdk-dapp/wrappers/*` surfaces. The React components below are
 * now provided by local stubs in `Externals/sdkDappComponentsStubs.tsx`.
 * Only `ACCOUNTS_ENDPOINT` still comes from the real v5 package.
 */
export { ACCOUNTS_ENDPOINT } from '@multiversx/sdk-dapp/out/apiCalls/endpoints';

export {
  CopyButton,
  ExtensionLoginButton,
  FormatAmount,
  LedgerLoginButton,
  Loader,
  NotificationModal,
  OperaWalletLoginButton,
  PageState,
  SignTransactionsModals,
  TransactionsTable,
  TransactionsToastList,
  WalletConnectLoginButton,
  WebWalletLoginButton,
  CrossWindowLoginButton,
  XaliasLoginButton,
  AuthenticatedRoutesWrapper,
  AxiosInterceptorContext,
  DappProvider,
  TransactionRow,
  ExplorerLink,
  AddressTable,
  Trim,
  ModalContainer,
  SignWithDeviceModal,
  SignWithExtensionModal,
  SignWithLedgerModal
} from './Externals/sdkDappComponentsStubs';
