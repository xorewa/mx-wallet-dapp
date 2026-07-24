/**
 * Comprehensive mock for @multiversx/sdk-dapp/out/* imports.
 * Used by Jest moduleNameMapper to avoid resolving .mjs/.cjs files.
 */

// Hooks
export const useGetAccountInfo = () => ({
  address: 'erd1testaddress123456789',
  account: { balance: '1000000000000000000', nonce: 0 },
  publicKey: 'test-public-key',
  ledgerAccount: null,
  walletConnectAccount: null,
  websocketEvent: null,
  websocketBatchEvent: null
});

export const useGetNetworkConfig = () => ({
  network: {
    id: 'devnet',
    apiAddress: 'https://devnet-api.multiversx.com',
    explorerAddress: 'https://devnet-explorer.multiversx.com',
    chainId: 'D'
  }
});

export const useGetLoginInfo = () => ({
  isLoggedIn: false,
  providerType: null,
  walletConnectLogin: null,
  ledgerLogin: null,
  tokenLogin: null,
  loginExpiresAt: null
});

export const useGetIsLoggedIn = () => false;
export const useGetLatestNonce = () => 0;

// Methods
export const getIsLoggedIn = () => false;
export const refreshAccount = jest.fn();
export const getEgldLabel = () => 'xEGLD';
export const getTransactions = jest.fn();
export const initApp = jest.fn();

// Hooks (stubs)
export const useTrackTransactionStatus = (_props?: any): any => ({
  isPending: false, isSuccessful: true, isFailed: false, isCompleted: true, batchId: null
});
export const useGetAccountProvider = (): any => ({ provider: null, providerType: null });
export const useGetActiveTransactionsStatus = (): any => ({
  pending: false, signed: false, fail: false, timedOut: false, hasTransactions: false
});
export const useGetSignMessageInfoStatus = (): any => ({ status: null, signature: null, errorMessage: null });
export const useSignTransactionsCommonData = (): any => ({ hasTransactions: false, onAbort: null, transactionsToSign: null });
export const useSignMessage = (): any => ({ signMessage: jest.fn(), sessionId: null, onAbort: null, onCancel: null });
export const useSignTransactionsWithDevice = (): any => ({ callback: jest.fn(), onSignTransaction: null, allTransactions: [], currentTransaction: null });
export const useSignTransactionsWithLedger = (): any => ({ callback: jest.fn(), onSignTransaction: null, allTransactions: [], currentTransaction: null });
export const useGetPendingTransactions = (): any => [];
export const useGetSignedTransactions = (): any => ({ signedTransactions: null });
export const useGetLastSignedMessageSession = (): any => [];
export const useGetSignMessageSession = (): any => [];
export const useGetNativeAuthConfig = (): any => ({});
export const useLoginService = (_props?: any): any => ({
  login: jest.fn(), logout: jest.fn(), refreshNativeAuthTokenLogin: jest.fn(),
  getNativeAuthLoginToken: () => null, setLoginToken: jest.fn(), setTokenLoginInfo: jest.fn()
});
export const useAddressScreens = (_props?: any): any => ({
  visible: false, accounts: [], setAccounts: jest.fn(), startIndex: 0,
  selectedAddress: null, onGoToPrevPage: jest.fn(), onGoToNextPage: jest.fn(),
  onSelectAddress: jest.fn(), defaultAddressesPerPage: 10
});
export const useAxiosInterceptorContext = (): any => ({
  interceptors: {}, addAxiosInterceptor: jest.fn(), loginInfo: {}
});
export const useTransactionsTracker = (_props?: any): any => {};
export const useBatchTransactionsTracker = (_props?: any): any => {};
export const useGetTransactionSessions = (): any => [];

// Transaction operations
export const sendTransactions = jest.fn().mockResolvedValue({ sessionId: 'test-session', error: null, batchId: null });
export const sendBatchTransactions = jest.fn().mockResolvedValue({ sessionId: 'test-session', error: null, batchId: null });
export const signTransactions = jest.fn();
export const extractSessionId = jest.fn(() => 'test-session');
export const validateSignTransactions = jest.fn(() => ({ isValid: true, errors: [], parsedTransactions: [], txsDataTokens: [] }));
export const verifyMessage = jest.fn(() => ({ isValid: true, message: 'test' }));
export const getInterpretedTransaction = jest.fn((tx: any) => tx);

// Store
export const store = { getState: () => ({}), dispatch: jest.fn() };
export const getStore = () => store;
export const createDAppStore = () => store;
export const getReactStore = () => store;
export const createBoundedStore = () => store;

// Store actions
export const setLedgerLogin = jest.fn();
export const setWalletConnectLogin = jest.fn();
export const loginAction = jest.fn();
export const logoutAction = jest.fn();
export const sdkDappLogoutAction = jest.fn();
export const setAccount = jest.fn();
export const sdkDappSetAccount = jest.fn();
export const initializeNetworkConfig = jest.fn();

// Store selectors
export const explorerAddressSelector = (_state: any) => 'https://devnet-explorer.multiversx.com';
export const apiAddressSelector = (_state: any) => 'https://devnet-api.multiversx.com';
export const transactionsSliceSelector = (_state: any) => null;
export const transactionsToSignSelector = (_state: any) => null;

// Constants
export const ACCOUNTS_ENDPOINT = 'accounts';
export const TRANSACTIONS_ENDPOINT = 'transactions';
export const CUSTOM_TOAST_DEFAULT_DURATION = 6000;

// Utils
export const formatAmount = ({ value, denomination = 0 }: any) => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return String(num / Math.pow(10, denomination) || 0);
};
export const parseAmount = (value: string, decimals: number) => {
  return parseFloat(value) * Math.pow(10, decimals);
};
export const stringIsInteger = (value: string) => /^\d+$/.test(value);
export const stringIsFloat = (value: string) => /^\d+\.?\d*$/.test(value);
export const maxDecimals = (value: string, max: number) => {
  const parts = value.split('.');
  return parts[1] ? parts[0] + '.' + parts[1].slice(0, max) : value;
};
export const trimUsernameDomain = (value: string) => value;
export const getWebviewToken = () => null;

// Native auth — sdkDapp.ts calls nativeAuth() as a function
export const nativeAuth = () => ({
  getToken: jest.fn(() => 'mock-token'),
  getNativeAuthConfig: jest.fn(() => ({}))
});

// Enums
export const EnvironmentsEnum = { devnet: 'devnet', mainnet: 'mainnet', testnet: 'testnet' };
export const TransactionTypesEnum = {};
export const SignedMessageStatusesEnum = {
  signed: 'signed', notSigned: 'not_signed', pending: 'pending', failed: 'failed', cancelled: 'cancelled'
};
export const LoginMethodsEnum = {
  none: 'none', ledger: 'ledger', wallet: 'wallet', walletconnect: 'walletconnect',
  extension: 'extension', extra: 'extra', metamask: 'metamask'
};
export const ProviderType = {};
