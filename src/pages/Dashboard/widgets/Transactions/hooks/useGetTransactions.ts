import { useState } from 'react';
import { apiTimeout, transactionSize } from 'config';
import {
  getInterpretedTransaction,
  getTransactions,
  InterpretedTransactionType,
  ServerTransactionType,
  useGetAccount,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { TransactionsPropsType } from '../types';

export const useGetTransactions = (payload?: TransactionsPropsType) => {
  const { address } = useGetAccount();
  const {
    network: { apiAddress, explorerAddress }
  } = useGetNetworkConfig();

  const [isLoading, setIsLoading] = useState(false);
  const [transactions, setTransactions] = useState<
    InterpretedTransactionType[]
  >([]);

  const fetchTransactions = async () => {
    try {
      setIsLoading(true);

      // sdk-dapp's getTransactions hits the flat /transactions endpoint (no
      // address in the URL path) -- sender/receiver/condition are the only
      // thing scoping results to this account, not an optional filter on
      // top of an already-scoped request. The previous `sender + must` only
      // matched transactions this account SENT, silently excluding every
      // RECEIVED transfer (confirmed live: a real incoming transfer was
      // present in the account's real transaction count but never appeared
      // in this list). `sender + receiver + should` (OR) matches sdk-dapp's
      // own default condition and is what actually returns the account's
      // full history -- verified live, count now matches
      // /accounts/{address}/transactions/count exactly.
      const { data } = await getTransactions({
        apiAddress,
        sender: address,
        receiver: address,
        condition: 'should',
        transactionSize,
        apiTimeout,
        ...(payload ?? {})
      });

      const interpretedTransactions = data.map(
        (transaction: ServerTransactionType) =>
          getInterpretedTransaction({ transaction, address, explorerAddress })
      );

      setTransactions(interpretedTransactions);
    } catch (error) {
      console.error('Failed to fetch transactions', error);
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, transactions, getTransactions: fetchTransactions };
};
