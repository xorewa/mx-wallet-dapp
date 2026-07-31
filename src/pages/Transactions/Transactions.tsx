import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { EmptyState } from 'components/EmptyState';
import { OutputContainer } from 'components/OutputContainer';
import {
  getActiveTransactionsStatus,
  InterpretedTransactionType
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { AuthRedirectWrapper } from 'wrappers';
import {
  TransactionDetailsModal,
  TransactionRow
} from '../Dashboard/widgets/Transactions/components';
import { useGetTransactions } from '../Dashboard/widgets/Transactions/hooks';

// The API enforces a query-complexity budget (size × per-field cost) — at
// size=100 combined with withScResults (baked into getTransactions), it
// returns "Complexity 20000 exceeded threshold 10000" and the request fails
// outright. 50 stays safely under that ceiling.
const FULL_PAGE_TRANSACTION_SIZE = 50;

export const Transactions = () => {
  const { isLoading, getTransactions, transactions } = useGetTransactions({
    transactionSize: FULL_PAGE_TRANSACTION_SIZE
  });
  const { activeNetwork } = useSelector(networkSelector);
  const { success } = getActiveTransactionsStatus();
  const [search, setSearch] = useState('');
  const [selectedTransaction, setSelectedTransaction] =
    useState<InterpretedTransactionType | null>(null);

  useEffect(() => {
    if (success) {
      getTransactions();
    }
  }, [success]);

  useEffect(() => {
    getTransactions();
  }, [activeNetwork]);

  const filteredTransactions = useMemo(() => {
    if (!search.trim()) {
      return transactions;
    }

    const term = search.trim().toLowerCase();

    return transactions.filter((transaction) =>
      JSON.stringify(transaction).toLowerCase().includes(term)
    );
  }, [transactions, search]);

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center justify-between'>
          <h1 className='text-3xl font-semibold text-neutral-100'>
            Transactions
          </h1>
          <input
            className='w-64 rounded-low border border-neutral-700 bg-neutral-950 px-4 py-2 text-sm text-neutral-200 placeholder-neutral-600'
            onChange={(event) => setSearch(event.target.value)}
            placeholder='Search Transactions...'
            value={search}
          />
        </div>

        {!isLoading && filteredTransactions.length === 0 ? (
          <EmptyState
            text='No transactions available. You have not made any transactions as of yet.'
            showViewAll={false}
          />
        ) : (
          <OutputContainer isLoading={isLoading} className='p-0'>
            <div className='w-full rounded-medium'>
              {filteredTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.txHash}
                  transaction={transaction}
                  onSelect={setSelectedTransaction}
                />
              ))}
            </div>
          </OutputContainer>
        )}

        {selectedTransaction && (
          <TransactionDetailsModal
            transaction={selectedTransaction}
            onClose={() => setSelectedTransaction(null)}
          />
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
