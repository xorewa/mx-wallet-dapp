import {
  faArrowDown,
  faArrowUp,
  faCircleXmark,
  faFileContract,
  faHandshake,
  faLock,
  IconDefinition
} from '@fortawesome/free-solid-svg-icons';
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

// Simple, safe icon mapping: a plain value transfer gets a direction arrow,
// known staking/delegation call names get a purpose-specific icon, and any
// other smart-contract call (arbitrary method names, can't be exhaustively
// mapped) falls back to a generic contract icon rather than guessing.
const iconFor = (methodName: string, isOutgoing: boolean): IconDefinition => {
  const name = methodName.toLowerCase();
  if (name === 'transaction') {
    return isOutgoing ? faArrowUp : faArrowDown;
  }
  if (name.includes('stake')) {
    return faLock;
  }
  if (name.includes('delegat')) {
    return faHandshake;
  }
  return faFileContract;
};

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
  const methodName = transaction.transactionDetails.method.name;

  return (
    <button
      className='grid w-full grid-cols-[90px_1fr_2fr_140px] items-center gap-4 border-b border-canopy-line px-4 py-3 text-left text-sm last:border-b-0 hover:bg-canopy-bg3'
      onClick={() => onSelect(transaction)}
      type='button'
    >
      <span
        className='text-canopy-offDim'
        title={transaction.transactionDetails.age.tooltip}
      >
        {transaction.transactionDetails.age.timeAgo}
      </span>
      <span
        className={classNames('flex items-center gap-2 truncate', {
          'text-canopy-terracotta': isFailed,
          'text-canopy-off': !isFailed
        })}
      >
        <FontAwesomeIcon
          icon={isFailed ? faCircleXmark : iconFor(methodName, isOutgoing)}
          className='h-3.5 w-3.5 shrink-0'
        />
        {isFailed ? `Failed: ${methodName}` : methodName}
      </span>
      <span className='truncate text-canopy-offDim'>
        {isOutgoing ? 'To' : 'From'}{' '}
        <span className='text-canopy-off'>{truncateAddress(counterparty)}</span>
      </span>
      <span
        className={classNames('text-right', {
          'text-canopy-terracotta': isFailed,
          'text-canopy-forest': !isFailed && !isOutgoing,
          'text-canopy-off': !isFailed && isOutgoing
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
