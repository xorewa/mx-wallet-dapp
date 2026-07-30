import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { EmptyState } from 'components/EmptyState';
import { OutputContainer } from 'components/OutputContainer';
import { getActiveTransactionsStatus, TransactionsTable } from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { useGetTransactions } from './hooks';
import { TransactionsPropsType } from './types';

export const Transactions = (props: TransactionsPropsType) => {
  const { isLoading, getTransactions, transactions } =
    useGetTransactions(props);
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

  return (
    <div className='flex flex-col'>
      <OutputContainer isLoading={isLoading} className='p-0'>
        <div className='w-full h-full overflow-x-auto bg-white shadow rounded-lg'>
          <TransactionsTable transactions={transactions} />
        </div>
      </OutputContainer>
    </div>
  );
};
