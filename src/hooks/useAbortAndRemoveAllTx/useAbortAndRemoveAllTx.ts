import { useSignTransactionsCommonData } from 'lib';

/**
 * DEFERRED (§5.1): v4 removeAllTransactionsToSign/removeAllSignedTransactions were
 * removed in v5 (sign state is manager-owned, not a redux store). Until the sign
 * flow is rewired, abort is a no-op against the inert deferred sign-modal state.
 */
export const useAbortAndRemoveAllTxs = () => {
  const { onAbort, transactionsToSign } = useSignTransactionsCommonData();

  return () => {
    onAbort(transactionsToSign?.sessionId);
  };
};
