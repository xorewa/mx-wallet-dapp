import { faCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import {
  FormatAmount,
  InterpretedTransactionType,
  useGetAccount
} from 'lib/sdkDapp';

const FAILED_STATUSES = ['fail', 'invalid', 'notExecuted', 'rewardReverted'];

const truncateAddress = (address: string) =>
  `${address.slice(0, 8)}...${address.slice(-6)}`;

interface TransactionRowProps {
  transaction: InterpretedTransactionType;
  onSelect: (transaction: InterpretedTransactionType) => void;
}

export const TransactionRow = ({
  transaction,
  onSelect
}: TransactionRowProps) => {
  const { address } = useGetAccount();
  const isFailed = FAILED_STATUSES.includes(transaction.status);
  const isOutgoing = transaction.sender === address;
  const counterparty = isOutgoing ? transaction.receiver : transaction.sender;
  const primaryToken = transaction.transactionDetails.transactionTokens[0];

  return (
    <button
      className='grid w-full grid-cols-[90px_1fr_2fr_140px] items-center gap-4 border-b border-neutral-850 px-4 py-3 text-left text-sm last:border-b-0 hover:bg-neutral-850'
      onClick={() => onSelect(transaction)}
      type='button'
    >
      <span
        className='text-neutral-500'
        title={transaction.transactionDetails.age.tooltip}
      >
        {transaction.transactionDetails.age.timeAgo}
      </span>
      <span
        className={classNames('flex items-center gap-1.5 truncate', {
          'text-danger-400': isFailed,
          'text-neutral-200': !isFailed
        })}
      >
        {isFailed && (
          <FontAwesomeIcon
            icon={faCircleXmark}
            className='h-3.5 w-3.5 shrink-0'
          />
        )}
        {isFailed
          ? `Failed: ${transaction.transactionDetails.method.name}`
          : transaction.transactionDetails.method.name}
      </span>
      <span className='truncate text-neutral-400'>
        {isOutgoing ? 'To' : 'From'}{' '}
        <span className='text-neutral-300'>
          {truncateAddress(counterparty)}
        </span>
      </span>
      <span
        className={classNames('text-right', {
          'text-danger-400': isFailed,
          'text-neutral-200': !isFailed
        })}
      >
        {isFailed ? (
          'Failed'
        ) : primaryToken ? (
          <>
            {isOutgoing ? '-' : '+'}
            <FormatAmount
              value={primaryToken.value}
              decimals={primaryToken.decimals}
              egldLabel={primaryToken.ticker}
            />
          </>
        ) : (
          <>
            {isOutgoing ? '-' : '+'}
            <FormatAmount value={transaction.value} />
          </>
        )}
      </span>
    </button>
  );
};
