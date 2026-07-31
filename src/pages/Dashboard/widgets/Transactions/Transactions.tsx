import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { EmptyState } from 'components/EmptyState';
import { MxLink } from 'components/MxLink';
import { OutputContainer } from 'components/OutputContainer';
import {
  getActiveTransactionsStatus,
  InterpretedTransactionType,
  useGetAccount
} from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetTransactionsCountQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { TransactionDetailsModal, TransactionRow } from './components';
import { useGetTransactions } from './hooks';
import { TransactionsPropsType } from './types';

export const Transactions = (props: TransactionsPropsType) => {
  const { address } = useGetAccount();
  const { isLoading, getTransactions, transactions } =
    useGetTransactions(props);
  const [selectedTransaction, setSelectedTransaction] =
    useState<InterpretedTransactionType | null>(null);
  const { data: totalCount } = useGetTransactionsCountQuery(address);
  const { activeNetwork } = useSelector(networkSelector);
  const { success } = getActiveTransactionsStatus();

  useEffect(() => {
    if (success) {
      getTransactions();
    }
  }, [success]);

  useEffect(() => {
    getTransactions();
  }, [activeNetwork]);

  if (!isLoading && transactions.length === 0) {
    return (
      <EmptyState
        text='No transactions available. You have not made any transactions as of yet.'
        showViewAll={false}
      />
    );
  }

  const hasMore = Boolean(totalCount && totalCount > transactions.length);

  return (
    <div className='flex flex-col'>
      {hasMore && (
        <div className='mb-3 flex items-center justify-end gap-3'>
          <span className='text-xs text-neutral-500'>{totalCount}</span>
          <MxLink
            className='rounded-low bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700'
            data-testid={DataTestIdsEnum.transactionsViewAllBtn}
            to={RouteNamesEnum.transactions}
          >
            View All
          </MxLink>
        </div>
      )}
      <OutputContainer isLoading={isLoading} className='p-0'>
        <div className='w-full rounded-lg'>
          {transactions.map((transaction) => (
            <TransactionRow
              key={transaction.txHash}
              transaction={transaction}
              onSelect={setSelectedTransaction}
            />
          ))}
        </div>
      </OutputContainer>
      {hasMore && (
        <p className='mt-3 text-center text-xs text-neutral-600'>
          +{(totalCount ?? 0) - transactions.length} More...
        </p>
      )}
      {selectedTransaction && (
        <TransactionDetailsModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}
    </div>
  );
};
