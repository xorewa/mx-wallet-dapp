// v5 sdk-dapp runtime surface (NewArc fork), re-pointed from removed v4 paths per the
// official sdk-dapp@5 migration guide. v5 is an architectural change, not a path rename:
//  - sending/signing: `getAccountProvider().signTransactions/signMessage` + `TransactionManager.send/track`
//  - React state:    `out/react/*` hooks
//  - non-React state: `out/methods/*` getters
//  - v4 login buttons / signing hooks / `newTransaction` are REMOVED (rewritten at call sites in M2.3/M2.4)

// --- nativeAuth ---
import { nativeAuth } from '@multiversx/sdk-dapp/out/services/nativeAuth/nativeAuth';

export { nativeAuth };
export { decodeNativeAuthToken } from '@multiversx/sdk-dapp/out/services/nativeAuth/helpers/decodeNativeAuthToken';
export { decodeLoginToken } from '@multiversx/sdk-dapp/out/services/nativeAuth/helpers/decodeLoginToken';

const { getToken } = nativeAuth();
export { getToken };

// --- provider (sign / send) — v5 entry point ---
import { getAccountProvider } from '@multiversx/sdk-dapp/out/providers/helpers/accountProvider';
export { getAccountProvider };
export { TransactionManager } from '@multiversx/sdk-dapp/out/managers/TransactionManager';
export { ProviderFactory } from '@multiversx/sdk-dapp/out/providers/ProviderFactory';
export { UnlockPanelManager } from '@multiversx/sdk-dapp/out/managers/UnlockPanelManager';
export { signMessage } from '@multiversx/sdk-dapp/out/providers/strategies/helpers/signMessage/signMessage';
export { verifyMessage } from '@multiversx/sdk-dapp/out/providers/DappProvider/helpers/signMessage/verifyMessage';
export { checkIsValidSender } from '@multiversx/sdk-dapp/out/providers/strategies/helpers/signTransactions/helpers/getCommonData/helpers/checkIsValidSender';
export { getAccountFromApi } from '@multiversx/sdk-dapp/out/apiCalls/account/getAccountFromApi';
export { refreshNativeAuthTokenLogin } from '@multiversx/sdk-dapp/out/utils/account/refreshNativeAuthTokenLogin';

// --- network / account (non-React methods) ---
export { getEgldLabel } from '@multiversx/sdk-dapp/out/methods/network/getEgldLabel';
export { getNetworkConfig } from '@multiversx/sdk-dapp/out/methods/network/getNetworkConfig';
export { getAccount } from '@multiversx/sdk-dapp/out/methods/account/getAccount';
export { getAccountInfo } from '@multiversx/sdk-dapp/out/methods/account/getAccountInfo';
export { getAddress } from '@multiversx/sdk-dapp/out/methods/account/getAddress';
export { getIsLoggedIn } from '@multiversx/sdk-dapp/out/methods/account/getIsLoggedIn';
export { getLatestNonce } from '@multiversx/sdk-dapp/out/methods/account/getLatestNonce';
export { getLoginInfo } from '@multiversx/sdk-dapp/out/methods/loginInfo/getLoginInfo';

// --- React hooks ---
export { useGetAccount } from '@multiversx/sdk-dapp/out/react/account/useGetAccount';
export { useGetAccountInfo } from '@multiversx/sdk-dapp/out/react/account/useGetAccountInfo';
export { useGetIsLoggedIn } from '@multiversx/sdk-dapp/out/react/account/useGetIsLoggedIn';
export { useGetLatestNonce } from '@multiversx/sdk-dapp/out/react/account/useGetLatestNonce';
export { useGetNetworkConfig } from '@multiversx/sdk-dapp/out/react/network/useGetNetworkConfig';
export { useGetLoginInfo } from '@multiversx/sdk-dapp/out/react/loginInfo/useGetLoginInfo';
export { useGetPendingTransactions } from '@multiversx/sdk-dapp/out/react/transactions/useGetPendingTransactions';
export { useGetTransactionSessions } from '@multiversx/sdk-dapp/out/react/transactions/useGetTransactionSessions';
export { useSelector } from '@multiversx/sdk-dapp/out/react/store/useSelector';

// --- account / transaction utils ---
export { refreshAccount } from '@multiversx/sdk-dapp/out/utils/account/refreshAccount';
export { trimUsernameDomain } from '@multiversx/sdk-dapp/out/utils/account/trimUsernameDomain';
export { addressIsValid } from '@multiversx/sdk-dapp/out/utils/validation/addressIsValid';
export { getInterpretedTransaction } from '@multiversx/sdk-dapp/out/utils/transactions/getInterpretedTransaction';
export { getTransactions } from '@multiversx/sdk-dapp/out/apiCalls/transactions/getTransactions';
export { trackTransactions } from '@multiversx/sdk-dapp/out/methods/trackTransactions/trackTransactions';
export { setAxiosInterceptors } from '@multiversx/sdk-dapp/out/utils/network/setAxiosInterceptors';

// --- store actions (toasts) ---
export {
  addCustomToast,
  removeCustomToast,
  removeTransactionToast
} from '@multiversx/sdk-dapp/out/store/actions/toasts/toastsActions';

// --- amounts / validation (sdk-dapp-utils v3) ---
export { formatAmount } from '@multiversx/sdk-dapp-utils/out/helpers/formatAmount';
export { parseAmount } from '@multiversx/sdk-dapp-utils/out/helpers/parseAmount';
export { stringIsFloat } from '@multiversx/sdk-dapp-utils/out/helpers/stringIsFloat';
export { stringIsInteger } from '@multiversx/sdk-dapp-utils/out/helpers/stringIsInteger';

export { maxDecimals } from '@multiversx/sdk-dapp/out/utils/validation/maxDecimals';

// --- logout: v5 via the active provider, honoring v5 options ---
export const logout = async (options?: {
  shouldAttemptReLogin?: boolean;
  shouldBroadcastLogoutAcrossTabs?: boolean;
  hasConsentPopup?: boolean;
}) => {
  const { getAccountProvider } = await import(
    '@multiversx/sdk-dapp/out/providers/helpers/accountProvider'
  );
  const { logout: sdkLogout } = await import(
    '@multiversx/sdk-dapp/out/providers/DappProvider/helpers/logout/logout'
  );
  return sdkLogout({
    provider: getAccountProvider().getProvider(),
    options
  });
};

// --- getAccountProviderType: v5 — the active provider's type (non-hook, sync) ---
// getAccountProvider() returns the DappProvider wrapper; getType() is sync on it.
export const getAccountProviderType = () => getAccountProvider().getType();

// NOTE: removed v4 exports (no v5 equivalent) — rewritten at call sites in M2.3/M2.4:
//   sendTransactions / sendBatchTransactions / signTransactions (→ getAccountProvider + TransactionManager)
//   newTransaction (→ `new Transaction` from sdk-core)
//   useSignTransactions* / useSendBatchTransactions / useTrackTransactionStatus / useBatchTransactionsTracker
//   useSignMessage / useGetSignMessageSession / useGetSignMessageInfoStatus / useGetLastSignedMessageSession
//   getWebviewToken / getAccountProviderType / getIsProviderEqualTo / loginWithExternalProvider
//   useAddressScreens / useGetIsWalletConnectV2Initialized / extractSessionId / checkIsValidSender
//   removeAllSignedTransactions / removeAllTransactionsToSign / deleteTransactionToast
//   setTransactionsToSignedState / setTransactionsDisplayInfoState / getIsNativeAuthSingingForbidden
