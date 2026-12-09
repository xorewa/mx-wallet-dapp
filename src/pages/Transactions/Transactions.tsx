import { useEffect, useMemo, useState } from 'react';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { OutputContainer } from 'components/OutputContainer';
import {
  getActiveTransactionsStatus,
  InterpretedTransactionType,
  useGetAccount
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { AuthRedirectWrapper } from 'wrappers';
import { CanopyEmptyState } from '../Dashboard/components';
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
const FAILED_STATUSES = ['fail', 'invalid', 'notExecuted', 'rewardReverted'];

type TypeFilter = 'all' | 'sent' | 'received' | 'staking' | 'failed';

const isStakingMethod = (methodName: string) => {
  const name = methodName.toLowerCase();
  return name.includes('stake') || name.includes('delegat');
};

const dayKeyFor = (timestamp: number) => {
  const date = new Date(timestamp * 1000);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(date, today)) {
    return 'Today';
  }
  if (isSameDay(date, yesterday)) {
    return 'Yesterday';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric'
  });
};

export const Transactions = () => {
  const { isLoading, getTransactions, transactions, hasMore, loadMore, error } =
    useGetTransactions({
      transactionSize: FULL_PAGE_TRANSACTION_SIZE
    });
  const { activeNetwork } = useSelector(networkSelector);
  const { address } = useGetAccount();
  const { success } = getActiveTransactionsStatus();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [selectedTransaction, setSelectedTransaction] =
    useState<InterpretedTransactionType | null>(null);

  useEffect(() => {
    if (success) {
      getTransactions();
    }
  }, [success]);

  useEffect(() => {
    getTransactions();
    setSelectedTransaction(null);
  }, [activeNetwork, address]);

  const failedCount = useMemo(
    () =>
      transactions.filter((tx) => FAILED_STATUSES.includes(tx.status)).length,
    [transactions]
  );

  // Bug #2, fixed: this used to filter on JSON.stringify(transaction), so
  // typing something like "true" or "1" silently matched internal fields
  // (gas price, shard numbers, booleans) no one can see. Scope is now
  // exactly what's stated below the search box: address, hash, or method.
  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const isOutgoing = transaction.sender === address;
      const methodName = transaction.transactionDetails.method.name;
      const isFailed = FAILED_STATUSES.includes(transaction.status);

      if (
        typeFilter === 'sent' &&
        !(isOutgoing && !isStakingMethod(methodName))
      ) {
        return false;
      }
      if (
        typeFilter === 'received' &&
        !(!isOutgoing && !isStakingMethod(methodName))
      ) {
        return false;
      }
      if (typeFilter === 'staking' && !isStakingMethod(methodName)) {
        return false;
      }
      if (typeFilter === 'failed' && !isFailed) {
        return false;
      }

      if (!term) {
        return true;
      }

      return (
        transaction.sender.toLowerCase().includes(term) ||
        transaction.receiver.toLowerCase().includes(term) ||
        transaction.txHash.toLowerCase().includes(term) ||
        methodName.toLowerCase().includes(term)
      );
    });
  }, [transactions, search, typeFilter, address]);

  const groupedTransactions = useMemo(() => {
    const groups = new Map<string, InterpretedTransactionType[]>();

    filteredTransactions.forEach((transaction) => {
      const key = dayKeyFor(transaction.timestamp);
      const existing = groups.get(key) ?? [];
      existing.push(transaction);
      groups.set(key, existing);
    });

    return Array.from(groups.entries());
  }, [filteredTransactions]);

  const filterPillClassName = (active: boolean, danger = false) =>
    classNames(
      'rounded-full border px-[15px] py-[9px] text-[13px] font-medium',
      active
        ? danger
          ? 'border-danger-600/40 text-danger-400'
          : 'border-canopy-forestDim bg-canopy-forest/[0.14] text-success-400'
        : danger
        ? 'border-danger-600/40 text-danger-400'
        : 'border-canopy-lineStrong text-canopy-offDim hover:text-canopy-off'
    );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col font-canopySans text-canopy-off'>
        <div className='mb-[18px] flex items-end justify-between gap-4'>
          <div>
            <h1 className='text-[28px] font-semibold text-canopy-off'>
              Transactions
            </h1>
            <p className='mt-1.5 text-sm text-canopy-offDim'>
              {transactions.length} loaded · newest first
              {hasMore ? ' · more available' : ''}
            </p>
          </div>
        </div>

        <div className='mb-3.5 flex flex-wrap items-center gap-2.5'>
          <div className='relative min-w-[240px] flex-1'>
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className='pointer-events-none absolute left-3.5 top-1/2 h-3 w-3 -translate-y-1/2 text-canopy-offDim'
            />
            <input
              className='w-full rounded-[8px] border border-neutral-700 bg-neutral-950 py-[11px] pl-[38px] pr-3.5 text-sm text-canopy-off placeholder-canopy-offDim/60'
              onChange={(event) => setSearch(event.target.value)}
              placeholder='Search by address, hash or method'
              value={search}
            />
          </div>
          <button
            type='button'
            onClick={() => setTypeFilter('all')}
            className={filterPillClassName(typeFilter === 'all')}
          >
            All
          </button>
          <button
            type='button'
            onClick={() => setTypeFilter('sent')}
            className={filterPillClassName(typeFilter === 'sent')}
          >
            Sent
          </button>
          <button
            type='button'
            onClick={() => setTypeFilter('received')}
            className={filterPillClassName(typeFilter === 'received')}
          >
            Received
          </button>
          <button
            type='button'
            onClick={() => setTypeFilter('staking')}
            className={filterPillClassName(typeFilter === 'staking')}
          >
            Staking
          </button>
          {failedCount > 0 && (
            <button
              type='button'
              onClick={() => setTypeFilter('failed')}
              className={filterPillClassName(typeFilter === 'failed', true)}
            >
              Failed <span className='opacity-70'>{failedCount}</span>
            </button>
          )}
        </div>

        {!isLoading && filteredTransactions.length === 0 ? (
          <CanopyEmptyState
            headline='No transactions available.'
            description={
              hasMore
                ? 'No matching transactions in the loaded history. Load more to continue searching.'
                : 'No matching transactions in your loaded history.'
            }
          />
        ) : (
          <OutputContainer isLoading={isLoading} className='p-0'>
            <div className='rounded-[14px] border border-canopy-line bg-canopy-bg2 p-2'>
              {groupedTransactions.map(([day, dayTransactions], index) => (
                <div key={day}>
                  <div
                    className={classNames(
                      'px-3 pb-2.5 font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim',
                      index === 0 ? 'pt-1.5' : 'pt-3.5'
                    )}
                  >
                    {day}
                  </div>
                  {dayTransactions.map((transaction) => (
                    <TransactionRow
                      key={transaction.txHash}
                      transaction={transaction}
                      onSelect={setSelectedTransaction}
                    />
                  ))}
                </div>
              ))}
            </div>
          </OutputContainer>
        )}

        {error && (
          <div role='alert' className='mt-3 text-danger-400'>
            {error}{' '}
            <button
              type='button'
              onClick={hasMore ? loadMore : getTransactions}
            >
              Retry
            </button>
          </div>
        )}
        {hasMore && (
          <button
            type='button'
            disabled={isLoading}
            onClick={loadMore}
            className='mt-4 self-center rounded-lg border border-canopy-line px-4 py-2 disabled:opacity-50'
          >
            Load older transactions
          </button>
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
