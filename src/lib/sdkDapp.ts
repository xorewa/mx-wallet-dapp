/**
 * sdk-dapp v5 compatibility barrel.
 *
 * Re-exports the subset of sdk-dapp APIs that survived the v4→v5 migration
 * from their (possibly renamed) v5 paths, and routes all deleted APIs through
 * the local `sdkDappCompat` module.
 *
 * See `sdkDappCompat.ts` for the reconstructed implementations of the deleted
 * hooks, services and utilities.
 */
import { nativeAuth } from '@multiversx/sdk-dapp/out/services/nativeAuth/nativeAuth';
import { replyToDapp as originalReplyToDapp } from '@multiversx/sdk-js-web-wallet-io/out/replyToDapp/replyToDapp';
import { ExtendedReplyWithPostMessageType, ReplyWithRedirectType } from 'types';

/* -------------------------------------------------------------------------- */
/*  Real v5 exports (paths survived or were renamed)                          */
/* -------------------------------------------------------------------------- */

export { getEgldLabel } from '@multiversx/sdk-dapp/out/methods/network/getEgldLabel';
export { getTransactions } from '@multiversx/sdk-dapp/out/apiCalls/transactions/getTransactions';
export { refreshAccount } from '@multiversx/sdk-dapp/out/utils/account/refreshAccount';
export { getAccount } from '@multiversx/sdk-dapp/out/methods/account/getAccount';
export { getAddress } from '@multiversx/sdk-dapp/out/methods/account/getAddress';
export { decodeNativeAuthToken } from '@multiversx/sdk-dapp/out/services/nativeAuth/helpers/decodeNativeAuthToken';
export { decodeLoginToken } from '@multiversx/sdk-dapp/out/services/nativeAuth/helpers/decodeLoginToken';
export { addressIsValid } from '@multiversx/sdk-dapp/out/utils/validation/addressIsValid';
export { getInterpretedTransaction } from '@multiversx/sdk-dapp/out/utils/transactions/getInterpretedTransaction/getInterpretedTransaction';
export { matchPath } from '@multiversx/sdk-dapp/out/utils/window/matchPath';
export { getExplorerAddress } from '@multiversx/sdk-dapp/out/methods/network/getExplorerAddress';

// React hooks that survived in v5 (out/react/*)
export { useGetAccount } from '@multiversx/sdk-dapp/out/react/account/useGetAccount';
export { useGetAccountInfo } from '@multiversx/sdk-dapp/out/react/account/useGetAccountInfo';
export { useGetIsLoggedIn } from '@multiversx/sdk-dapp/out/react/account/useGetIsLoggedIn';
export { useGetLatestNonce } from '@multiversx/sdk-dapp/out/react/account/useGetLatestNonce';
export { useGetLoginInfo } from '@multiversx/sdk-dapp/out/react/loginInfo/useGetLoginInfo';
export { useGetNetworkConfig } from '@multiversx/sdk-dapp/out/react/network/useGetNetworkConfig';
export { useGetPendingTransactions } from '@multiversx/sdk-dapp/out/react/transactions/useGetPendingTransactions';
export { useGetFailedTransactions } from '@multiversx/sdk-dapp/out/react/transactions/useGetFailedTransactions';
export { useGetSuccessfulTransactions } from '@multiversx/sdk-dapp/out/react/transactions/useGetSuccessfulTransactions';
export { useGetTransactionSessions } from '@multiversx/sdk-dapp/out/react/transactions/useGetTransactionSessions';

/* -------------------------------------------------------------------------- */
/*  Deleted APIs — routed through local compat module                         */
/* -------------------------------------------------------------------------- */

export {
  // transaction services
  sendTransactions,
  signTransactions,
  sendBatchTransactions,
  sendBatchTransactions as sendBatchTransactionsSdkDapp,
  removeTransactionsToSign,
  removeAllSignedTransactions,
  removeAllTransactionsToSign,
  deleteTransactionToast,
  setTransactionsDisplayInfoState,
  setTransactionsToSignedState,
  updateSignedTransactions,
  // transaction helpers
  extractSessionId,
  checkIsValidSender,
  // provider utils
  getAccountProviderType,
  getIsProviderEqualTo,
  getWebviewToken,
  loginWithExternalProvider,
  logout,
  // amount utils
  formatAmount,
  parseAmount,
  // validation
  stringIsInteger,
  stringIsFloat,
  // storage / toasts
  storage,
  addNewCustomToast,
  // hooks - account
  useGetAccountProvider,
  useGetIsWalletConnectV2Initialized,
  // hooks - transactions
  useGetActiveTransactionsStatus,
  useGetSignedTransactions,
  useGetSignTransactionsError,
  useGetLastPendingTransactionHash,
  useSignTransactions,
  useSignTransactionsCommonData,
  useSignTransactionsWithDevice,
  useSignTransactionsWithLedger,
  useSendBatchTransactions,
  useTrackTransactionStatus,
  useTransactionsTracker,
  useBatchTransactionsTracker,
  useCheckBatch,
  // hooks - sign message
  useSignMessage,
  useGetSignMessageSession,
  useGetSignMessageInfoStatus,
  useGetLastSignedMessageSession,
  verifyMessage,
  // hooks - login
  useLoginService,
  useAddressScreens,
  // wrappers
  useAxiosInterceptorContext,
  // other
  trimUsernameDomain,
  useGetAccountFromApi
} from './sdkDappCompat';

// maxDecimals survived in v5 at a different path
export { maxDecimals } from '@multiversx/sdk-dapp/out/utils/validation/maxDecimals';

// newTransaction was in out/models (deleted). Re-export from sdk-core.
export { Transaction as newTransaction } from '@multiversx/sdk-core/out';

// getIsNativeAuthSingingForbidden was deleted from nativeAuth helpers.
// Provide a local stub.
export const getIsNativeAuthSingingForbidden = (
  _props?: any
): boolean => false;

const { getToken } = nativeAuth();
export { getToken };

export const replyToDapp: (
  props: {
    callbackUrl: string;
    webwiewApp?: HTMLIFrameElement | null;
    postMessageData?: ExtendedReplyWithPostMessageType;
    transactionData?: ReplyWithRedirectType['transactionData'];
  },
  extensionReplyToDapp?: (props: ExtendedReplyWithPostMessageType) => void
) => void = originalReplyToDapp as any; // use as any to allow extending input params
