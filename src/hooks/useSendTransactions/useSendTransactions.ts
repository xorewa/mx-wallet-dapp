import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { Transaction } from 'lib/sdkCore';
import {
  getAccountProvider,
  ProviderTypeEnum,
  TransactionsDisplayInfoType,
  useGetAccountInfo
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';

import { releaseNonce, reserveNonce } from './helpers/nonceSequencer';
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
    account: { nonce, address }
  } = useGetAccountInfo();
  const { activeNetwork } = useSelector(networkSelector);
  const navigate = useNavigate();
  const provider = getAccountProvider();
  const providerType = provider.getType();
  const [transactionStatus, setTransactionStatus] =
    useState<SendTransactionsStatusType>('idle');

  const shouldRemoveUsernames = providerType === ProviderTypeEnum.walletConnect;

  const sendTransactions = async (
    transactions: Transaction[],
    signing?: { delayedGuardianRegistration?: boolean }
  ) => {
    setTransactionStatus('pending');

    // See nonceSequencer's own comment for why this can't be
    // useGetAccountInfo()'s cached nonce, sdk-dapp's refreshAccount(), or
    // even a plain one-shot fetch of the account. A failed reservation
    // (real chain nonce unverifiable) must surface as a failed send, not
    // silently fall back to a guessed value.
    let freshNonce = nonce;
    if (!params?.skipAddNonce) {
      try {
        freshNonce = await reserveNonce({
          apiAddress: activeNetwork.apiAddress,
          address
        });
      } catch (error) {
        console.error('Could not reserve a verified nonce', error);
        setTransactionStatus('fail');
        return null;
      }
    }

    const mappedTransactions = transactions.map((tx, index) => {
      if (!params?.skipAddNonce) {
        tx.nonce = BigInt(freshNonce + index);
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
        ...(signing?.delayedGuardianRegistration
          ? { delayedGuardianRegistration: true }
          : {}),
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
    // failure here directly. Unlike onFail (an on-chain rejection, where the
    // nonce genuinely got consumed), nothing here ever reached the chain, so
    // every nonce this call reserved is given back -- highest first, since
    // releaseNonce only rolls back a reservation that's still the most
    // recent one (see its own comment).
    if (!sessionId) {
      setTransactionStatus('fail');

      if (!params?.skipAddNonce) {
        for (let i = mappedTransactions.length - 1; i >= 0; i--) {
          releaseNonce({
            apiAddress: activeNetwork.apiAddress,
            address,
            nonce: freshNonce + i
          });
        }
      }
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
