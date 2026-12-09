import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { OutputContainer } from 'components/OutputContainer';
import {
  getActiveTransactionsStatus,
  InterpretedTransactionType,
  useGetAccount
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { TransactionDetailsModal, TransactionRow } from './components';
import { useGetTransactions } from './hooks';
import { TransactionsPropsType } from './types';
import { CanopyEmptyState } from '../../components';

// Truncation feedback ("+N more") lived here too, duplicating the
// CanopyPanel header's own "View All" -- both pointed at the exact same
// /transactions destination, so it was redundant rather than a genuinely
// different affordance. Dropped in favor of the single header action,
// consistent with Tokens/NFTs.
export const Transactions = (props: TransactionsPropsType) => {
  const { isLoading, getTransactions, transactions } =
    useGetTransactions(props);
  const [selectedTransaction, setSelectedTransaction] =
    useState<InterpretedTransactionType | null>(null);
  const { address } = useGetAccount();
  const { activeNetwork } = useSelector(networkSelector);
  const { success } = getActiveTransactionsStatus();

  useEffect(() => {
    if (success) {
      getTransactions();
    }
  }, [success]);

  useEffect(() => {
    getTransactions();
    setSelectedTransaction(null);
  }, [activeNetwork, address]);

  if (!isLoading && transactions.length === 0) {
    return (
      <CanopyEmptyState
        headline='No transactions available.'
        description='You have not made any transactions as of yet.'
      />
    );
  }

  return (
    <div className='flex flex-col px-2 pb-2 font-canopySans'>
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
      {selectedTransaction && (
        <TransactionDetailsModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}
    </div>
  );
};
