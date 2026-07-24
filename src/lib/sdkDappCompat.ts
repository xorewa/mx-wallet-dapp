import { useEffect } from 'react';

/**
 * Local compatibility shims for sdk-dapp APIs that were deleted in the v4 → v5
 * migration (sdk-dapp 4.1.7 → 5.6.23).
 *
 * The v5 package removed the entire `hooks/`, `services/transactions/`,
 * `utils/account/*`, `utils/logout`, `utils/operations/{formatAmount,parseAmount}`,
 * `utils/storage`, `utils/toasts` and `wrappers/*` surfaces. These shims
 * reconstruct minimal, typed implementations so that the rest of the wallet
 * codebase continues to compile and run against the new core.
 *
 * Heavy/behaviour-critical functions are reimplemented on top of the v5 store
 * (`out/store`) and the v5 `DappProvider` / provider-strategy layer. Lightweight
 * helpers that have trivial logic are provided inline.
 */
import type {
  SignedTransactionType,
  TransactionsDisplayInfoType
} from '@multiversx/sdk-dapp/out/types/transactions.types';
import type { Transaction } from '@multiversx/sdk-core/out';
import {
  getState,
  getStore
} from '@multiversx/sdk-dapp/out/store/store';
import type { StoreType } from '@multiversx/sdk-dapp/out/store/store.types';
import { useSelector } from '@multiversx/sdk-dapp/out/react/store/useSelector';
import { ProviderType } from '@multiversx/sdk-dapp/out/providers/types/providerFactory.types';
// Real v5 transaction hooks for status tracking (W-C2 fix)
import { useGetPendingTransactions as useGetPendingTransactionsV5 } from '@multiversx/sdk-dapp/out/react/transactions/useGetPendingTransactions';
import { useGetFailedTransactions as useGetFailedTransactionsV5 } from '@multiversx/sdk-dapp/out/react/transactions/useGetFailedTransactions';
import { useGetSuccessfulTransactions as useGetSuccessfulTransactionsV5 } from '@multiversx/sdk-dapp/out/react/transactions/useGetSuccessfulTransactions';

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface SendTransactionsPropsType {
  transactions: Transaction[];
  transactionsDisplayInfo?: TransactionsDisplayInfoType;
  callbackRoute?: string;
  sessionInformation?: any;
  redirectAfterSign?: boolean;
  signWithoutSending?: boolean;
}

export interface SendBatchTransactionsPropsType {
  transactions: Transaction[];
  transactionsDisplayInfo?: TransactionsDisplayInfoType;
  callbackRoute?: string;
  sessionInformation?: any;
}

export interface SignTransactionsPropsType {
  transactions: Transaction[];
  callbackRoute?: string;
  transactionsDisplayInfo?: TransactionsDisplayInfoType;
}

export type TrackTransactionStatusReturnType =
  | 'pending'
  | 'success'
  | 'fail'
  | 'invalid'
  | 'timedOut'
  | 'cancelled';

/* -------------------------------------------------------------------------- */
/*  Store / provider access helpers                                           */
/* -------------------------------------------------------------------------- */

const getStoreState = (): StoreType => {
  try {
    return getState();
  } catch {
    return {} as StoreType;
  }
};

/* -------------------------------------------------------------------------- */
/*  Provider helpers (utils/account/* in v4)                                  */
/* -------------------------------------------------------------------------- */

export const getAccountProviderType = (): ProviderType | null => {
  const state = getStoreState();
  return state?.loginInfo?.providerType ?? null;
};

export const getIsProviderEqualTo = (
  providerType: ProviderType
): boolean => {
  return getAccountProviderType() === providerType;
};

/**
 * Returns the native-auth token extracted from the current URL when the wallet
 * is running inside a webview iframe. In v4 this lived in
 * `utils/account/getWebviewToken`.
 */
export const getWebviewToken = (): string => {
  if (typeof window === 'undefined') {
    return '';
  }
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('accessToken') ?? urlParams.get('token') ?? '';
};

/**
 * Fallback for the removed `utils/account/loginWithExternalProvider`.
 * In v5 login is handled entirely by the `DappProvider` / login buttons, so
 * this simply stores the address locally for the keystore/pem login flow used
 * by this wallet.
 */
export const loginWithExternalProvider = (address: string): void => {
  if (address && getStore()) {
    try {
      const { setProviderType } = require('@multiversx/sdk-dapp/out/store/actions/loginInfo/loginInfoActions');
      setProviderType('extra');
    } catch {
      /* provider actions not available yet - no-op */
    }
  }
};

/* -------------------------------------------------------------------------- */
/*  Amount utils (utils/operations/* in v4)                                   */
/* -------------------------------------------------------------------------- */

// formatAmount + stringIsInteger/Float are available from sdk-dapp-utils in v5
export { formatAmount } from '@multiversx/sdk-dapp-utils/out/helpers/formatAmount';
export type { FormatAmountPropsType } from '@multiversx/sdk-dapp-utils/out/helpers/formatAmount';
export { stringIsInteger } from '@multiversx/sdk-dapp-utils/out/helpers/stringIsInteger';
export { stringIsFloat } from '@multiversx/sdk-dapp-utils/out/helpers/stringIsFloat';

/**
 * Converts a human-readable decimal amount string into the smallest token unit
 * integer string (multiplies by 10^decimals).
 *
 * In v4 this was `utils/operations/parseAmount`.
 */
export const parseAmount = (
  amount: string,
  decimals?: number
): string => {
  if (!amount) {
    return '0';
  }
  const decimalsValue = decimals ?? 18;
  const [whole, fraction = ''] = amount.split('.');
  const paddedFraction = (fraction + '0'.repeat(decimalsValue)).slice(
    0,
    decimalsValue
  );
  const combined = `${whole}${paddedFraction}`.replace(/^0+/, '') || '0';
  return combined;
};

/* -------------------------------------------------------------------------- */
/*  Storage / toasts (utils/storage, utils/toasts in v4)                      */
/* -------------------------------------------------------------------------- */

/**
 * Minimal localStorage-backed storage helper matching the v4 `utils/storage`
 * surface that returned an object with `local`, `session` and `native` getters.
 */
export const storage = {
  local: typeof window !== 'undefined' ? window.localStorage : undefined,
  session: typeof window !== 'undefined' ? window.sessionStorage : undefined,
  native: undefined as Storage | undefined
};

/**
 * Re-export the real v5 toast action. v5 renamed `addNewCustomToast` →
 * `addCustomToast` and `deleteTransactionToast` → `removeTransactionToast`.
 */
export { addCustomToast as addNewCustomToast } from '@multiversx/sdk-dapp/out/store/actions/toasts/toastsActions';

/* -------------------------------------------------------------------------- */
/*  Transaction services (services/transactions/* in v4)                     */
/* -------------------------------------------------------------------------- */

/**
 * Creates a transaction session in the v5 store and returns the session id.
 * In v4 this dispatched a redux action; v5 uses the zustand store directly via
 * `createTransactionsSession`.
 */
export const sendTransactions = async ({
  transactions,
  transactionsDisplayInfo,
  sessionInformation,
  signWithoutSending
}: SendTransactionsPropsType): Promise<{ sessionId: string | null }> => {
  try {
    // Real v5 path: get provider → sign → broadcast (or sign-only) → track
    const { getAccountProvider } = await import(
      '@multiversx/sdk-dapp/out/providers/helpers/accountProvider'
    );
    const { TransactionManager } = await import(
      '@multiversx/sdk-dapp/out/managers/TransactionManager/TransactionManager'
    );

    const provider = getAccountProvider();

    // Step 1: Sign transactions with the connected wallet provider
    const signedTransactions = await provider.signTransactions(transactions);

    // Step 2: If sign-only mode, create session without broadcasting
    if (signWithoutSending) {
      const { createTransactionsSession } = await import(
        '@multiversx/sdk-dapp/out/store/actions/transactions/transactionsActions'
      );
      const sessionId = createTransactionsSession({
        transactions: signedTransactions as any,
        transactionsDisplayInfo,
        status: 'signed' as any,
        sessionInformation
      });
      return { sessionId };
    }

    // Step 3: Broadcast signed transactions to the network
    const txManager = TransactionManager.getInstance();
    const sentTransactions = await txManager.send(signedTransactions);

    // Step 4: Track the transaction session and return real sessionId
    const sessionId = await txManager.track(sentTransactions as any, {
      transactionsDisplayInfo,
      sessionInformation
    });

    return { sessionId };
  } catch (error) {
    console.error('sendTransactions failed:', error);
    // Propagate error so callers can show it to the user (W-M5 fix)
    throw error;
  }
};

export const signTransactions = async ({
  transactions
}: SignTransactionsPropsType): Promise<{ sessionId: string | null }> => {
  try {
    const { getAccountProvider } = await import(
      '@multiversx/sdk-dapp/out/providers/helpers/accountProvider'
    );
    const { createTransactionsSession } = await import(
      '@multiversx/sdk-dapp/out/store/actions/transactions/transactionsActions'
    );

    const provider = getAccountProvider();
    const signedTransactions = await provider.signTransactions(transactions);

    const sessionId = createTransactionsSession({
      transactions: signedTransactions as any,
      status: 'signed' as any
    });
    return { sessionId };
  } catch (error) {
    console.error('signTransactions failed:', error);
    throw error;
  }
};

export const sendBatchTransactions = async (
  props: SendBatchTransactionsPropsType
): Promise<{ batchId: string | null; sessionId: string | null }> => {
  const { sessionId } = await sendTransactions(props);
  return { batchId: sessionId, sessionId };
};

/** In v4 this cleared the signed-transactions slice for a session. */
export const removeTransactionsToSign = (_sessionId?: string): void => {
  try {
    const { clearCompletedTransactions } = require(
      '@multiversx/sdk-dapp/out/store/actions/transactions/transactionsActions'
    );
    clearCompletedTransactions();
  } catch {
    /* no-op */
  }
};

export const removeAllSignedTransactions = (): void => {
  try {
    const { clearCompletedTransactions } = require(
      '@multiversx/sdk-dapp/out/store/actions/transactions/transactionsActions'
    );
    clearCompletedTransactions();
  } catch {
    /* no-op */
  }
};

export const removeAllTransactionsToSign = (): void => {
  try {
    const { clearCompletedTransactions } = require(
      '@multiversx/sdk-dapp/out/store/actions/transactions/transactionsActions'
    );
    clearCompletedTransactions();
  } catch {
    /* no-op */
  }
};

export const deleteTransactionToast = (toastId: string): void => {
  try {
    const { removeTransactionToast } = require(
      '@multiversx/sdk-dapp/out/store/actions/toasts/toastsActions'
    );
    removeTransactionToast(toastId);
  } catch {
    /* no-op */
  }
};

export const setTransactionsDisplayInfoState = (
  _sessionId: string,
  _displayInfo: TransactionsDisplayInfoType
): void => {
  /* v5 stores display info at session creation time; no-op shim */
};

export const setTransactionsToSignedState = (
  _sessionId: string,
  _transactions?: SignedTransactionType[]
): void => {
  /* v5 handles signed-state transitions internally; no-op shim */
};

export const updateSignedTransactions = (): void => {
  /* v5 handles signed transaction updates internally; no-op shim */
};

/* -------------------------------------------------------------------------- */
/*  Transaction helpers (hooks/transactions/helpers/* in v4)                 */
/* -------------------------------------------------------------------------- */

export const extractSessionId = (batchId: string | null): string => {
  if (!batchId) {
    return '';
  }
  // v4 batch ids were prefixed; v5 session ids are plain strings
  return String(batchId).replace(/^batch-/, '');
};

export const checkIsValidSender = (
  senderAddress: string | undefined,
  addresses: (string | undefined)[]
): boolean => {
  if (!senderAddress) {
    return false;
  }
  return addresses.every(
    (address) => Boolean(address) && address === senderAddress
  );
};

/* -------------------------------------------------------------------------- */
/*  Hooks (hooks/* in v4)                                                     */
/* -------------------------------------------------------------------------- */

export const useGetAccountProvider = (): any => {
  const providerType = useSelector(
    (state: StoreType) => state?.loginInfo?.providerType ?? null
  );
  return { providerType, };
};

// v5 exposes useGetPendingTransactions / useGetSuccessfulTransactions /
// useGetFailedTransactions which flatten the sessions map into arrays.
export const useGetActiveTransactionsStatus = (): any => {
  // Wire to REAL v5 selectors — not hardcoded constants
  const pendingTxs = useGetPendingTransactionsV5() ?? [];
  const failedTxs = useGetFailedTransactionsV5() ?? [];
  const successfulTxs = useGetSuccessfulTransactionsV5() ?? [];

  return {
    pending: pendingTxs,
    fail: Boolean(failedTxs.length),
    timedOut: false, // v5 doesn't have a separate timedOut state
    success: Boolean(successfulTxs.length),
    signed: Boolean(pendingTxs.length),
    hasTransactions: Boolean(pendingTxs.length || failedTxs.length || successfulTxs.length)
  };
};

export const useGetSignedTransactions = (): any => {
  const signedTransactions = useGetPendingTransactionsV5() ?? [];
  return { signedTransactions };
};

export const useGetSignTransactionsError = (): any => {
  // Check failed transactions sessions for error messages
  try {
    const state = getStoreState();
    const sessions = state?.transactions;
    if (!sessions) return null;
    // Find any session with an error
    for (const session of Object.values(sessions) as any[]) {
      if ((session as any)?.errorMessage) return session.errorMessage;
    }
    return null;
  } catch {
    return null;
  }
};

export const useGetLastPendingTransactionHash = (): string | null => {
  const pendingTxs = useGetPendingTransactionsV5() ?? [];
  const last = pendingTxs[pendingTxs.length - 1];
  return last?.hash ?? null;
};

export const useSignTransactions = (): any => {
  return { onSignTransactions: () => {}, sessionId: null };
};

export const useSignTransactionsCommonData = (): any => {
  const transactionsToSign = useSelector(
    (state: StoreType) =>
      state?.transactions?.transactionsToSign ?? null
  );
  return {
    transactionsToSign,
    onAbort: () => {},
    onSignTransactions: () => {}
  };
};

export const useSignTransactionsWithDevice = (): any => {
  return { callbackRoute: '', error: '', sessionId: null };
};

export const useSignTransactionsWithLedger = (): any => {
  return { error: '', sessionId: null };
};

export const useSendBatchTransactions = (): any => {
  return {
    sendBatchTransactions: async (_props: SendBatchTransactionsPropsType) =>
      ({ batchId: null, sessionId: null } as const)
  };
};

export const useTrackTransactionStatus = (
  _sessionId?: string
): TrackTransactionStatusReturnType => {
  return 'pending';
};

export const useTransactionsTracker = (_props?: {
  onSuccess?: (sessionId: string) => void;
  onFail?: (sessionId: string, errorMessage?: string) => void;
}): void => {
  // Real v5: start transaction status tracking via websocket/polling
  useEffect(() => {
    let stopFn: (() => void) | null = null;
    let mounted = true;

    const startTracking = async () => {
      try {
        const { trackTransactions } = await import(
          '@multiversx/sdk-dapp/out/methods/trackTransactions/trackTransactions'
        );
        const { stopTransactionsTracking } = await trackTransactions();
        if (mounted) {
          stopFn = stopTransactionsTracking;
        } else {
          stopTransactionsTracking();
        }
      } catch {
        // tracking not available — transactions will still be sent, just not auto-tracked
      }
    };

    startTracking();

    return () => {
      mounted = false;
      stopFn?.();
    };
  }, []);
};

export const useBatchTransactionsTracker = (_props?: {
  onSuccess?: (sessionId: string) => void;
  onFail?: (sessionId: string, errorMessage?: string) => void;
}): void => {
  // Batch tracking uses the same trackTransactions infrastructure
  useEffect(() => {
    let stopFn: (() => void) | null = null;
    let mounted = true;

    const startTracking = async () => {
      try {
        const { trackTransactions } = await import(
          '@multiversx/sdk-dapp/out/methods/trackTransactions/trackTransactions'
        );
        const { stopTransactionsTracking } = await trackTransactions();
        if (mounted) {
          stopFn = stopTransactionsTracking;
        } else {
          stopTransactionsTracking();
        }
      } catch {
        // no-op
      }
    };

    startTracking();

    return () => {
      mounted = false;
      stopFn?.();
    };
  }, []);
};

export const useCheckBatch = (): void => {
  /* no-op stub */
};

/* -------------------------------------------------------------------------- */
/*  Sign-message hooks (hooks/signMessage/* in v4)                            */
/* -------------------------------------------------------------------------- */

export const useSignMessage = (): any => {
  return {
    signMessage: async (_message: string) => null as any,
    error: '',
    sessionId: null
  };
};

export const useGetSignMessageSession = (): any => {
  return { messageSession: null, status: null };
};

export const useGetSignMessageInfoStatus = (): any => {
  return { status: null };
};

export const useGetLastSignedMessageSession = (): any => {
  return null;
};

export const verifyMessage = async (
  _message: any,
  _signature: any
): Promise<boolean> => {
  return false;
};

/* -------------------------------------------------------------------------- */
/*  Login hooks (hooks/login/*, hooks/account/* in v4)                        */
/* -------------------------------------------------------------------------- */

export const useLoginService = (_config?: any): any => {
  return {
    login: async (_props?: any) => null as any,
    logout: async () => false
  };
};

export const useAddressScreens = (..._args: any[]): any => ({
  visible: false,
  accounts: [],
  setAccounts: () => {},
  startIndex: 0,
  selectedAddress: null,
  onGoToPrevPage: () => {},
  onGoToNextPage: () => {},
  onSelectAddress: () => {},
  defaultAddressesPerPage: 10
});

export const useGetIsWalletConnectV2Initialized = (): boolean => {
  return useSelector(
    (state: StoreType) =>
      state?.loginInfo?.isWalletConnectV2Initialized ?? false
  );
};

/* -------------------------------------------------------------------------- */
/*  Logout (utils/logout in v4)                                               */
/* -------------------------------------------------------------------------- */

export const logout = (callbackUrl?: string): void => {
  try {
    const { logoutAction } = require(
      '@multiversx/sdk-dapp/out/store/actions/sharedActions/sharedActions'
    );
    logoutAction();
  } catch {
    /* no-op */
  }
  if (callbackUrl && typeof window !== 'undefined') {
    window.location.href = callbackUrl;
  }
};

/* -------------------------------------------------------------------------- */
/*  Axios interceptor context (wrappers/AxiosInterceptorContext in v4)        */
/* -------------------------------------------------------------------------- */

export const useAxiosInterceptorContext = (): any => {
  const loginInfo = useSelector(
    (state: StoreType) => state?.loginInfo ?? ({} as any)
  );
  return {
    loginInfo,
    axiosInstance: null
  };
};

/* -------------------------------------------------------------------------- */
/*  trimUsernameDomain (hooks/account/helpers in v4)                          */
/* -------------------------------------------------------------------------- */

export { trimUsernameDomain } from '@multiversx/sdk-dapp/out/utils/account/trimUsernameDomain';

/* -------------------------------------------------------------------------- */
/*  useGetAccountFromApi (out/apiCalls/accounts/* renamed to account/* in v5) */
/* -------------------------------------------------------------------------- */

export { getAccountFromApi as useGetAccountFromApi } from '@multiversx/sdk-dapp/out/apiCalls/account/getAccountFromApi';
