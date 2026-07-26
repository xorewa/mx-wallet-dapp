import { useGetAccountInfo, useGetNetworkConfig } from 'lib';
import {
  IPlainTransactionObject,
  parseSignUrl,
  validateSignTransactions
} from 'lib';

import { MultiSignTransactionType, TransactionsDataTokensType } from 'types';

interface ValidatedTxsStateType {
  executeAfterSign?: string;
  multiSignTxs: MultiSignTransactionType[];
  rawTxs: IPlainTransactionObject[];
  txErrors: { [key: string]: string };
  txsDataTokens: TransactionsDataTokensType;
  multiSigContract?: string | null;
}

export interface ValidateAndSignTxsReturnType extends ValidatedTxsStateType {
  sessionId: string | null;
}

const emptyState: ValidatedTxsStateType & {
  sessionId: string | null;
} = {
  multiSignTxs: [],
  txErrors: {},
  txsDataTokens: {},
  rawTxs: [],
  sessionId: null
};

/**
 * DEFERRED (§5.1): validates + parses the dapp hook transactions. The v4
 * `sendTransactions`/`sendBatchTransactionsSdkDapp`/`extractSessionId` send step was
 * removed in v5 (sending is driven by the auto-mounted SignTransactionsStateManager);
 * the actual sign+send must be rewired to v5's provider-driven flow in the §5.1
 * redesign. Until then this returns the validation result with a null sessionId so
 * the Sign page can surface validation errors without sending.
 */
export const useSignHookTransactions = () => {
  const {
    network: { chainId, apiAddress, apiTimeout, egldLabel }
  } = useGetNetworkConfig();

  const {
    account: { address, balance }
  } = useGetAccountInfo();

  const apiConfig = {
    baseURL: apiAddress,
    timeout: parseInt(String(apiTimeout))
  };

  const signHookTransactions = async (
    hookUrl: string
  ): Promise<ValidateAndSignTxsReturnType> => {
    // 1. get the raw transactions
    const { txs: rawTxs, executeAfterSign } =
      parseSignUrl<IPlainTransactionObject>(hookUrl);

    // 2. validate the transactions
    const txData = await validateSignTransactions({
      extractedTxs: rawTxs,
      address,
      egldLabel: String(egldLabel),
      balance,
      chainId: String(chainId),
      apiConfig
    });

    if (!txData || Object.keys(txData.errors).length > 0) {
      return {
        ...emptyState,
        txErrors: txData?.errors || {}
      };
    }

    // 3. (DEFERRED) sign + send via v5 manager — not yet rewired; sessionId null.
    return {
      executeAfterSign,
      multiSignTxs: txData.parsedTransactions,
      rawTxs,
      txErrors: txData.errors,
      txsDataTokens: txData.txsDataTokens,
      sessionId: null
    };
  };

  return signHookTransactions;
};
