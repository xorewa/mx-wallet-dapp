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
import { getTransactionFailureReason } from '../helpers/getTransactionFailureReason';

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

// Plain-language action label (Section A of the design handoff): the
// primary slot used to show a bare method name like "ESDTNFTTransfer".
// Same "can't be exhaustively mapped" limits as iconFor above -- known
// transfer/staking/delegation calls get real words, anything else keeps
// its raw method name rather than guessing at a translation.
const actionLabelFor = (
  methodName: string,
  isOutgoing: boolean,
  ticker?: string
): string => {
  const name = methodName.toLowerCase();
  if (name === 'transaction') {
    return isOutgoing
      ? `Sent ${ticker ?? ''}`.trim()
      : `Received ${ticker ?? ''}`.trim();
  }
  if (name.includes('nfttransfer')) {
    return 'NFT transfer';
  }
  if (name.includes('undelegat')) {
    return 'Undelegated';
  }
  if (name.includes('delegat')) {
    return 'Delegated';
  }
  if (name.includes('unstake')) {
    return 'Unstaked';
  }
  if (name.includes('stake')) {
    return 'Staked';
  }
  return methodName;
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
  const actionLabel = actionLabelFor(
    methodName,
    isOutgoing,
    primaryToken?.ticker
  );
  const failureReason = isFailed
    ? getTransactionFailureReason(transaction)
    : null;

  return (
    <button
      className='grid w-full grid-cols-[36px_1fr_150px_160px] items-center gap-3.5 rounded-[8px] px-3 py-3 text-left text-sm hover:bg-canopy-bg3'
      onClick={() => onSelect(transaction)}
      type='button'
    >
      <span
        className={classNames(
          'flex h-8 w-8 items-center justify-center rounded-full',
          isFailed
            ? 'bg-danger-600/[0.14] text-danger-400'
            : !isOutgoing
            ? 'bg-success-500/[0.14] text-success-400'
            : 'bg-canopy-bg3 text-canopy-offDim'
        )}
      >
        <FontAwesomeIcon
          icon={isFailed ? faCircleXmark : iconFor(methodName, isOutgoing)}
          className='h-3 w-3'
        />
      </span>
      <div className='min-w-0'>
        <div className='flex items-center gap-2 truncate font-medium text-canopy-off'>
          {actionLabel}
          {isFailed && (
            <span className='shrink-0 rounded-full bg-danger-600/[0.14] px-2 py-px font-canopyMono text-[11px] font-normal text-danger-400'>
              failed
            </span>
          )}
        </div>
        <div className='truncate font-canopyMono text-xs text-canopy-offDim'>
          {isOutgoing ? 'To' : 'From'} {truncateAddress(counterparty)}
          {failureReason && ` · ${failureReason}`}
        </div>
      </div>
      <span
        className='text-canopy-offDim'
        title={transaction.transactionDetails.age.tooltip}
      >
        {transaction.transactionDetails.age.timeAgo}
      </span>
      <span
        className={classNames('text-right font-medium', {
          'text-canopy-offDim': isFailed,
          'text-success-400': !isFailed && !isOutgoing,
          'text-canopy-off': !isFailed && isOutgoing
        })}
      >
        {isFailed ? (
          '—'
        ) : primaryToken ? (
          <>
            {isOutgoing ? '−' : '+'}
            <FormatAmount
              value={primaryToken.value}
              decimals={primaryToken.decimals}
              egldLabel={primaryToken.ticker}
            />
          </>
        ) : (
          <>
            {isOutgoing ? '−' : '+'}
            <FormatAmount value={transaction.value} />
          </>
        )}
      </span>
    </button>
  );
};
