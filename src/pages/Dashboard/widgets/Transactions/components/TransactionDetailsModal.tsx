import {
  faArrowUpRightFromSquare,
  faCircleCheck,
  faCircleXmark,
  faXmark
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useBackdropClickToClose } from 'hooks';
import {
  FormatAmount,
  InterpretedTransactionType,
  useGetAccount
} from 'lib/sdkDapp';
import { CopyButton } from 'lib/sdkDapp/components/CopyButton';

const FAILED_STATUSES = ['fail', 'invalid', 'notExecuted', 'rewardReverted'];

interface TransactionDetailsModalProps {
  transaction: InterpretedTransactionType;
  onClose: () => void;
}

const decodeTxData = (data: string) => {
  if (!data) {
    return '';
  }

  try {
    return atob(data);
  } catch {
    return data;
  }
};

const AddressRow = ({
  label,
  address,
  explorerLink,
  isContract
}: {
  label: string;
  address: string;
  explorerLink?: string;
  isContract?: boolean;
}) => (
  <div className='flex flex-col gap-1 border-t border-neutral-800 py-3 first:border-t-0'>
    <span className='text-xs text-neutral-500'>{label}</span>
    <span className='flex items-center gap-2 break-all text-sm text-neutral-200'>
      <span className='truncate'>{address}</span>
      {isContract && (
        <span className='shrink-0 text-xs text-neutral-500'>
          (Smart Contract)
        </span>
      )}
      <CopyButton text={address} />
      {explorerLink && (
        <a
          href={explorerLink}
          rel='noreferrer'
          target='_blank'
          className='shrink-0 text-neutral-500 hover:text-neutral-300'
          aria-label={`View ${label} in explorer`}
        >
          <FontAwesomeIcon
            icon={faArrowUpRightFromSquare}
            className='h-3 w-3'
          />
        </a>
      )}
    </span>
  </div>
);

export const TransactionDetailsModal = ({
  transaction,
  onClose
}: TransactionDetailsModalProps) => {
  const { address } = useGetAccount();
  const isFailed = FAILED_STATUSES.includes(transaction.status);
  const isOutgoing = transaction.sender === address;
  const primaryToken = transaction.transactionDetails.transactionTokens[0];
  const actionVerb = isOutgoing ? 'Sent' : 'Received';
  const actionLabel = primaryToken
    ? `${actionVerb} ${primaryToken.ticker}`
    : transaction.transactionDetails.method.name;
  const decodedData = decodeTxData(transaction.data);
  const absoluteDate = transaction.timestamp
    ? new Date(transaction.timestamp * 1000).toLocaleString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    : null;
  const backdropHandlers = useBackdropClickToClose(onClose);

  return (
    <div
      role='dialog'
      aria-modal='true'
      {...backdropHandlers}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4'
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className='relative w-full max-w-lg overflow-y-auto rounded-3xl bg-neutral-900 p-6'
        style={{ maxHeight: '90vh' }}
      >
        <button
          type='button'
          onClick={onClose}
          aria-label='Close'
          className='absolute right-6 top-6 text-neutral-500 hover:text-neutral-300'
        >
          <FontAwesomeIcon icon={faXmark} className='h-4 w-4' />
        </button>

        <h2 className='text-center text-xl font-semibold text-neutral-100'>
          Transaction Details
        </h2>

        <div
          className={classNames(
            'mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold',
            {
              'bg-danger-950 text-danger-400': isFailed,
              'bg-success-950 text-success-400': !isFailed
            }
          )}
        >
          <FontAwesomeIcon icon={isFailed ? faCircleXmark : faCircleCheck} />
          {isFailed ? 'Failed' : 'Success'}
        </div>

        <div className='mt-4 flex items-center justify-between'>
          <span className='text-sm text-neutral-200'>{actionLabel}</span>
          {!isFailed && (
            <span
              className={classNames(
                'text-sm font-semibold',
                isOutgoing ? 'text-neutral-200' : 'text-success-400'
              )}
            >
              {isOutgoing ? '-' : '+'}
              {primaryToken ? (
                <FormatAmount
                  value={primaryToken.value}
                  decimals={primaryToken.decimals}
                  egldLabel={primaryToken.ticker}
                />
              ) : (
                <FormatAmount value={transaction.value} />
              )}
            </span>
          )}
        </div>

        <AddressRow
          label='From'
          address={transaction.sender}
          explorerLink={transaction.links.senderLink}
          isContract={
            isOutgoing ? false : transaction.transactionDetails.isContract
          }
        />
        <AddressRow
          label='To'
          address={transaction.receiver}
          explorerLink={transaction.links.receiverLink}
          isContract={
            isOutgoing ? transaction.transactionDetails.isContract : false
          }
        />
        <AddressRow
          label='Transaction Hash'
          address={transaction.txHash}
          explorerLink={transaction.links.transactionLink}
        />

        <div className='flex flex-col gap-1 border-t border-neutral-800 py-3'>
          <span className='text-xs text-neutral-500'>Age</span>
          <span className='text-sm text-neutral-200'>
            {transaction.transactionDetails.age.timeAgo}
            {absoluteDate && ` — ${absoluteDate}`}
          </span>
        </div>

        {decodedData && (
          <div className='flex flex-col gap-1 border-t border-neutral-800 py-3'>
            <span className='text-xs text-neutral-500'>Data</span>
            <div className='flex items-start justify-between gap-2 rounded-low bg-neutral-950 p-3'>
              <span className='break-all text-xs text-neutral-300'>
                {decodedData}
              </span>
              <CopyButton text={decodedData} />
            </div>
          </div>
        )}

        {transaction.links.transactionLink && (
          <a
            className='mt-4 flex items-center justify-center gap-2 rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
            href={transaction.links.transactionLink}
            rel='noreferrer'
            target='_blank'
          >
            View in Explorer
            <FontAwesomeIcon
              icon={faArrowUpRightFromSquare}
              className='h-3.5 w-3.5'
            />
          </a>
        )}
      </div>
    </div>
  );
};
