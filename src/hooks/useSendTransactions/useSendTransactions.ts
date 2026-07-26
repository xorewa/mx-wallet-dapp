import { Dispatch, SetStateAction, useState } from 'react';
import { ProviderTypeEnum } from '@multiversx/sdk-dapp/out/providers/types/providerFactory.types';
import type { SignedTransactionType } from '@multiversx/sdk-dapp/out/types/transactions.types';
import {
  getAccountProvider,
  Transaction,
  TransactionManager,
  useGetAccountInfo,
  useGetLoginInfo
} from 'lib';
import { TransactionsDisplayInfoType } from 'types';

interface SendTransactionsParamsType {
  redirectRoute?: string;
  skipAddNonce?: boolean;
}

/**
 * v5 send flow (M2.4). v4's `sendTransactions`/`sendBatchTransactions` (which signed,
 * sent and tracked in one call) are gone; the v5 pattern is:
 *   const signed = await getAccountProvider().signTransactions(txs);
 *   const sent   = await TransactionManager.getInstance().send(signed);
 *   const id     = await TransactionManager.getInstance().track(sent, { transactionsDisplayInfo });
 * `TransactionManager.track` returns the session id and owns status toasts/tracking.
 */
export function useSendTransactions(params?: SendTransactionsParamsType) {
  const {
    account: { nonce }
  } = useGetAccountInfo();
  const { providerType } = useGetLoginInfo();
  const [, setLocalState] = useState<{
    setIsFormSubmitted?: React.Dispatch<React.SetStateAction<boolean>>;
  }>({});

  const [sessionId, setSessionId] = useState<string | null>(null);

  const shouldRemoveUsernames = providerType === ProviderTypeEnum.walletConnect;

  const prepareTransactions = (transactions: Transaction[]) =>
    transactions.map((tx, index) => {
      if (!params?.skipAddNonce) {
        tx.nonce = BigInt(nonce + index);
      }

      const plainTransactionObject = tx.toPlainObject();

      if (shouldRemoveUsernames) {
        delete plainTransactionObject.receiverUsername;
        delete plainTransactionObject.senderUsername;
      }

      return Transaction.newFromPlainObject(plainTransactionObject);
    });

  const sendTransactions = async (
    transactions: Transaction[],
    cancelInProvider?: Dispatch<SetStateAction<boolean>>
  ) => {
    setLocalState({ setIsFormSubmitted: cancelInProvider });

    const mappedTransactions = prepareTransactions(transactions);

    const signedTransactions = (await getAccountProvider().signTransactions(
      mappedTransactions
    )) as Transaction[];

    const txManager = TransactionManager.getInstance();
    const sentTransactions = (await txManager.send(
      signedTransactions
    )) as SignedTransactionType[];

    const sendSessionId = await txManager.track(sentTransactions, {
      transactionsDisplayInfo: {
        successMessage: 'Transactions successfully sent',
        submittedMessage: 'Success',
        processingMessage: 'Processing transactions'
      }
    });

    setSessionId(sendSessionId);
  };

  const sendBatchTransactions = async ({
    transactions,
    transactionsDisplayInfo,
    cancelInProvider
  }: {
    transactions: Transaction[][];
    transactionsDisplayInfo?: TransactionsDisplayInfoType;
    cancelInProvider?: Dispatch<SetStateAction<boolean>>;
  }) => {
    setLocalState({ setIsFormSubmitted: cancelInProvider });

    // Sign each group; preserve the batch (array-of-arrays) shape for sequential sending.
    const signedGroups: Transaction[][] = [];
    for (const group of transactions) {
      const signed = (await getAccountProvider().signTransactions(
        group
      )) as Transaction[];
      signedGroups.push(signed);
    }

    const txManager = TransactionManager.getInstance();
    const sentGroups = (await txManager.send(
      signedGroups
    )) as SignedTransactionType[][];

    const batchSessionId = await txManager.track(sentGroups, {
      transactionsDisplayInfo: transactionsDisplayInfo ?? {
        successMessage: 'Transactions successful',
        errorMessage: 'An error has occurred',
        submittedMessage: 'Success',
        processingMessage: 'Processing transactions',
        transactionDuration: 10000
      }
    });

    setSessionId(batchSessionId);
  };

  return {
    sendTransactions,
    sendBatchTransactions,
    sessionId
  };
}
