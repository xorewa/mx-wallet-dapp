import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Transaction } from 'lib/sdkCore';
import {
  getAccountProvider,
  ProviderTypeEnum,
  TransactionsDisplayInfoType,
  useGetAccountInfo
} from 'lib/sdkDapp';

import { sendAndTrackTransactions } from './helpers/sendAndTrackTransactions';

interface SendTransactionsParamsType {
  redirectRoute?: string;
  skipAddNonce?: boolean;
}

export type SendTransactionsStatusType =
  | 'idle'
  | 'pending'
  | 'success'
  | 'fail';

export function useSendTransactions(params?: SendTransactionsParamsType) {
  const {
    account: { nonce }
  } = useGetAccountInfo();
  const navigate = useNavigate();
  const provider = getAccountProvider();
  const providerType = provider.getType();
  const [transactionStatus, setTransactionStatus] =
    useState<SendTransactionsStatusType>('idle');

  const shouldRemoveUsernames = providerType === ProviderTypeEnum.walletConnect;

  const sendTransactions = async (transactions: Transaction[]) => {
    setTransactionStatus('pending');

    const mappedTransactions = transactions.map((tx, index) => {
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

    const transactionsDisplayInfo: TransactionsDisplayInfoType = {
      successMessage: 'Transactions successfully sent',
      submittedMessage: 'Success',
      processingMessage: 'Processing transactions',
      transactionDuration: 10000
    };

    // sdk-dapp's own tracker invokes these once it has finalized the
    // session's status, so the UI updates directly off that signal instead
    // of polling the (globally-shared) transaction-sessions store ourselves.
    const sessionId = await sendAndTrackTransactions({
      transactions: mappedTransactions,
      options: {
        transactionsDisplayInfo,
        onSuccess: async () => {
          setTransactionStatus('success');

          if (params?.redirectRoute) {
            navigate(params.redirectRoute);
          }
        },
        onFail: async () => {
          setTransactionStatus('fail');
        }
      }
    });

    // A null sessionId means signing/broadcasting itself failed (user
    // rejected, network error) before the transaction ever became pending —
    // onFail above never fires for that case, so it must be treated as a
    // failure here directly.
    if (!sessionId) {
      setTransactionStatus('fail');
    }

    return sessionId;
  };

  const sendBatchTransactions = async ({
    transactions,
    transactionsDisplayInfo
  }: {
    transactions: Transaction[][];
    transactionsDisplayInfo?: TransactionsDisplayInfoType;
  }) => {
    const defaultTransactionsDisplayInfo: TransactionsDisplayInfoType = {
      successMessage: 'Transactions successful',
      errorMessage: 'An error has occurred',
      submittedMessage: 'Success',
      processingMessage: 'Processing transactions',
      transactionDuration: 10000
    };

    await sendAndTrackTransactions({
      transactions,
      options: {
        transactionsDisplayInfo:
          transactionsDisplayInfo ?? defaultTransactionsDisplayInfo
      }
    });
  };

  const resetTransactionStatus = () => setTransactionStatus('idle');

  return {
    sendTransactions,
    sendBatchTransactions,
    transactionStatus,
    resetTransactionStatus
  };
}
