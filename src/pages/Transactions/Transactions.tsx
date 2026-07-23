import { useEffect, useState } from 'react';
import { OutputContainer } from 'components/OutputContainer';
import { TransactionRow } from 'components/sdkDapp.components';
import {
  getInterpretedTransaction,
  useGetNetworkConfig,
  useGetAccountInfo
} from 'lib';
import { DataTestIdsEnum } from 'localConstants';
import { useLazyGetTransactionsQuery } from 'redux/endpoints';
import { ServerTransactionType } from 'types';

const COLUMNS = ['TxHash', 'Age', 'Shard', 'From', 'To', 'Method', 'Value'];

type FilterType = 'all' | 'incoming' | 'outgoing';

export const Transactions = () => {
  const { websocketEvent, address } = useGetAccountInfo();
  const {
    network: { explorerAddress }
  } = useGetNetworkConfig();

  const [filter, setFilter] = useState<FilterType>('all');
  const [fetchTransactions, { data: transactions, isLoading }] =
    useLazyGetTransactionsQuery();

  useEffect(() => {
    fetchTransactions(address);
  }, [address, websocketEvent]);

  const interpretedTransactions = transactions?.map(
    (transaction: ServerTransactionType) =>
      getInterpretedTransaction({
        transaction,
        address,
        explorerAddress
      })
  );

  const filteredTransactions = interpretedTransactions?.filter((tx: any) => {
    if (filter === 'incoming') return tx.receiver === address;
    if (filter === 'outgoing') return tx.sender === address;
    return true;
  });

  if (!isLoading && transactions?.length === 0) {
    return (
      <div className='flex flex-col gap-4 p-4'>
        <h2 className='text-xl font-medium text-gray-800'>Transactions</h2>
        <OutputContainer>
          <p className='text-gray-400'>No transactions found</p>
        </OutputContainer>
      </div>
    );
  }

  return (
    <div
      className='flex flex-col gap-4 p-4'
      data-testid={DataTestIdsEnum.transactionsPage}
    >
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-medium text-gray-800'>Transactions</h2>
        <div className='flex gap-2'>
          {(['all', 'incoming', 'outgoing'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <OutputContainer isLoading={isLoading} className='p-0'>
        <div className='w-full h-full overflow-x-auto bg-white shadow rounded-lg'>
          <table className='w-full divide-y divide-gray-200 overflow-auto table-auto'>
            <thead className='bg-gray-50'>
              <tr>
                {COLUMNS.map((column) => (
                  <th
                    key={column}
                    scope='col'
                    className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 w-1/6'
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-200 bg-white'>
              {filteredTransactions?.map((transaction: any) => (
                <TransactionRow
                  key={transaction.txHash}
                  className='mx-transactions text-gray-500'
                  transaction={transaction}
                />
              ))}
            </tbody>
          </table>
        </div>
      </OutputContainer>
    </div>
  );
};
