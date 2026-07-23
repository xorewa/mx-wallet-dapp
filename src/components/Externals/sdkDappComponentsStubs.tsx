/**
 * Local stubs for sdk-dapp v4 UI components that were deleted in v5.
 * sdk-dapp-ui (v0.1.24) exports Stencil web components (mvx-* custom elements),
 * NOT React components. These stubs provide minimal React wrappers until
 * proper Stencil-to-React integration is built.
 *
 * Each stub implements just enough to not break the app. Replace with real
 * implementations as needed during feature development.
 */

// --- Simple display components ---

export const CopyButton = (props: any) => (
  <button
    className={props.className}
    data-testid={props.dataTestId}
    onClick={() => navigator.clipboard?.writeText(props.value || '')}
  >
    {props.children || 'Copy'}
  </button>
);

export const FormatAmount = (props: any) => {
  const { value, egldLabel } = props;
  const formatted = value ? `${value / 1e18} ${egldLabel || ''}` : `0 ${egldLabel || ''}`;
  return <span data-testid={props['data-testid'] || props.dataTestId}>{formatted.trim()}</span>;
};

export const PageState = (props: any) => (
  <div className={`page-state ${props.className || ''}`} data-testid={props.dataTestId}>
    {props.icon && <div className="mb-2">{props.icon}</div>}
    {props.title && <h3 className="text-lg font-medium">{props.title}</h3>}
    {props.description && <p className="text-sm text-gray-500">{props.description}</p>}
  </div>
);

export const Trim = (props: any) => {
  const { value, trim } = props;
  const text = String(value || '');
  if (trim && text.length > trim * 2) {
    return <span data-testid={props.dataTestId}>{text.slice(0, trim)}...{text.slice(-trim)}</span>;
  }
  return <span data-testid={props.dataTestId}>{text}</span>;
};

export const Loader = (props: any) => (
  <div className={props.className} data-testid={props.dataTestId}>
    <span className="animate-spin inline-block">⏳</span>
  </div>
);

export const ExplorerLink = (props: any) => {
  const { text, explorerAddress, address } = props;
  return (
    <a href={props.href || `${explorerAddress}/${address}`} target="_blank" rel="noreferrer">
      {text || address?.slice(0, 8) + '...'}
    </a>
  );
};

// --- Modal components ---

export const NotificationModal = (_props: any) => null;

export const ModalContainer = (props: any) => (
  <>{props.children}</>
);

export const SignTransactionsModals = (_props: any) => null;

export const SignWithDeviceModal = (_props: any) => null;
export const SignWithExtensionModal = (_props: any) => null;
export const SignWithLedgerModal = (_props: any) => null;

// --- Table components ---

export const TransactionsTable = (props: any) => (
  <div data-testid={props.dataTestId}>
    {props.transactions?.length || 0} transactions
  </div>
);

export const TransactionRow = (props: any) => {
  const { transaction } = props;
  return (
    <tr className={props.className}>
      <td>{transaction?.txHash?.slice(0, 8) || '...'}</td>
    </tr>
  );
};

export const AddressTable = (props: any) => (
  <div>{props.children}</div>
);

// --- Toast components ---

export const TransactionsToastList = (_props: any) => null;

// --- Login button components (stubs — real buttons come from sdk-dapp providers) ---

export const ExtensionLoginButton = (_props: any) => null;
export const LedgerLoginButton = (_props: any) => null;
export const OperaWalletLoginButton = (_props: any) => null;
export const WalletConnectLoginButton = (_props: any) => null;
export const WebWalletLoginButton = (_props: any) => null;
export const CrossWindowLoginButton = (_props: any) => null;
export const XaliasLoginButton = (_props: any) => null;

// --- Wrapper components (deleted in v5 — App.tsx uses initApp() instead) ---

export const DappProvider = (props: any) => (
  <>{props.children}</>
);

export const AuthenticatedRoutesWrapper = (props: any) => (
  <>{props.children}</>
);

export const AxiosInterceptorContext = {
  Provider: (props: any) => <>{props.children}</>,
  Interceptor: (props: any) => <>{props.children}</>,
  Listener: (_props: any) => null
};

// --- Type exports that were in sdk-dapp/UI ---
// These are defined locally to satisfy type imports

export type WithClassnameType = {
  className?: string;
};

export type LedgerLoginButtonPropsType = {
  loginButtonText?: string;
  callbackRoute?: string;
  nativeAuth?: boolean;
  onLoginRedirect?: () => void;
  className?: string;
  ['data-testid']?: string;
};

export type OperaWalletLoginButtonPropsType = LedgerLoginButtonPropsType;

export type WalletConnectLoginButtonPropsType = LedgerLoginButtonPropsType;
