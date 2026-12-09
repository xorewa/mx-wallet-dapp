import { useRef, useState } from 'react';
import axios from 'axios';
import { apiTimeout, transactionSize } from 'config';
import {
  getInterpretedTransaction,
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

  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [loadedIdentity, setLoadedIdentity] = useState('');
  const identity = JSON.stringify([
    apiAddress,
    explorerAddress,
    address,
    payload
  ]);
  const currentIdentity = useRef(identity);
  currentIdentity.current = identity;
  const request = useRef(0);
  const offset = useRef(0);
  const busy = useRef(false);
  const fetchTransactions = async (append = false) => {
    if (append && (busy.current || !hasMore || loadedIdentity !== identity))
      return;
    const requestId = ++request.current;
    const isCurrent = () =>
      request.current === requestId && currentIdentity.current === identity;
    const from = append ? offset.current : 0;
    busy.current = true;
    if (!append) {
      offset.current = 0;
      setHasMore(false);
    }
    setError('');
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
      //
      // Called directly instead of through sdk-dapp's getTransactions() --
      // that helper's param list is fixed (sender/receiver/condition/
      // after/before/search/size/withScResults/withUsername/status) with no
      // passthrough for anything else, so there is no way to ask it for
      // withLogs. Without it the API never returns `logs.events`, so a
      // failed transaction's real signalError reason (e.g. "not enough
      // gas") can never be read -- confirmed live against this project's
      // own LDevnet API: the identical query with withLogs=true returns
      // `logs.events[0]` for a real failed tx, without it `logs` is simply
      // absent from the response.
      const { transactionSize: requestedSize, ...restPayload } = payload ?? {};
      const { data } = await axios.get<ServerTransactionType[]>(
        `${apiAddress}/transactions`,
        {
          params: {
            sender: address,
            receiver: address,
            condition: 'should',
            size: requestedSize ?? transactionSize,
            withScResults: true,
            withLogs: true,
            ...restPayload,
            ...(from ? { from } : {})
          },
          ...(apiTimeout ? { timeout: parseInt(String(apiTimeout)) } : {})
        }
      );

      const interpretedTransactions = data.map(
        (transaction: ServerTransactionType) =>
          getInterpretedTransaction({ transaction, address, explorerAddress })
      );

      if (!isCurrent()) return;
      offset.current = from + data.length;
      setHasMore(data.length === (requestedSize ?? transactionSize));
      setLoadedIdentity(identity);
      setTransactions((previous) => {
        if (!append) return interpretedTransactions;
        const known = new Set(previous.map((tx) => tx.txHash));
        return [
          ...previous,
          ...interpretedTransactions.filter((tx) => {
            if (known.has(tx.txHash)) return false;
            known.add(tx.txHash);
            return true;
          })
        ];
      });
    } catch (caught) {
      if (isCurrent()) {
        setError('Could not load transactions. Please retry.');
        console.error('Failed to fetch transactions', caught);
      }
    } finally {
      if (isCurrent()) {
        busy.current = false;
        setIsLoading(false);
      }
    }
  };

  return {
    isLoading,
    transactions: loadedIdentity === identity ? transactions : [],
    hasMore: loadedIdentity === identity && hasMore,
    error,
    getTransactions: () => fetchTransactions(),
    loadMore: () => fetchTransactions(true)
  };
};
