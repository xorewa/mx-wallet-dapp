import { MultiSignTransactionType, SignedTransactionType } from 'types';
import { SignMessageStatusEnum } from 'types/sdkDappWebWalletCrossWindowProvider.types';

/**
 * DEFERRED (§5.1 sign-modal redesign): v5 sdk-dapp removed the entire v4 manual
 * sign-modal/session API (useSignTransactionsCommonData, useGetSignedTransactions,
 * useSignMessage, useGetSignMessageSession, useGetLastSignedMessageSession,
 * useGetSignMessageInfoStatus, useSignTransactionsWithDevice/Ledger,
 * useGetLastPendingTransactionHash, useGetSignTransactionsError) and replaced it
 * with the auto-mounted, dapp-side `SignTransactionsStateManager`. The web-wallet's
 * own dapp->wallet sign flow (Sign/SignMessage pages) must be rewired to v5's
 * provider-driven signing in the §5.1 redesign.
 *
 * These no-op stubs let the wallet COMPILE, BOOT, LOG IN and run the dashboard on
 * v5/v15 (manual-testable), while the dapp->wallet sign protocol is out of scope.
 * They return inert state so callers short-circuit without touching a removed store.
 */

export interface SignedSessionType {
  signature?: string;
  status?: string;
  message?: string;
  errorMessage?: string;
  transactions?: SignedTransactionType[];
}

export const useSignTransactionsCommonData = (): {
  onAbort: (sessionId?: string) => void;
  transactionsToSign: { sessionId?: string } | null;
} => ({
  onAbort: () => undefined,
  transactionsToSign: null
});

export const useGetSignedTransactions = (): {
  signedTransactions: Record<string, SignedSessionType>;
} => ({ signedTransactions: {} });

export const useGetAccountProvider = (): { providerType: string | null } => ({
  providerType: null
});

export const useGetActiveTransactionsStatus = (): {
  pending: boolean;
  fail: boolean;
  success: boolean;
} => ({ pending: false, fail: false, success: false });

export const useGetLastPendingTransactionHash = (): string | null => null;

export const useGetSignTransactionsError = (): string | null => null;

export const useSignTransactionsWithDevice = (opts?: {
  onCancel?: () => void;
}): {
  onSignTransaction: () => void;
  allTransactions: MultiSignTransactionType[];
  currentTransaction: MultiSignTransactionType | null;
} => {
  void opts;
  return {
    onSignTransaction: () => undefined,
    allTransactions: [],
    currentTransaction: null
  };
};

export const useSignTransactionsWithLedger = useSignTransactionsWithDevice;

export const useSignMessage = (): {
  sessionId: string | null;
  signMessage: (opts: { message: string; callbackRoute: string }) => void;
  onAbort: () => void;
  onCancel: (opts: { errorMessage: string; callbackRoute: string }) => void;
} => ({
  sessionId: null,
  signMessage: () => undefined,
  onAbort: () => undefined,
  onCancel: () => undefined
});

export const useGetSignMessageSession = (
  sessionId: string | null
): SignedSessionType | null => {
  void sessionId;
  return null;
};

export const useGetLastSignedMessageSession = (): SignedSessionType | null =>
  null;

export const useGetSignMessageInfoStatus = (): {
  errorMessage: string | null;
} => ({ errorMessage: null });

export { SignMessageStatusEnum };
