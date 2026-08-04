import {
  faCircleCheck,
  faCircleXmark,
  faSpinner
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from 'components/Button';
import { SendTransactionsStatusType } from 'hooks';
import { DataTestIdsEnum } from 'localConstants';

interface TransactionProcessingScreenProps {
  status: SendTransactionsStatusType;
  successMessage: string;
  failMessage?: string;
  onDone: () => void;
  onTryAgain: () => void;
}

export const TransactionProcessingScreen = ({
  status,
  successMessage,
  failMessage = 'Transaction failed. Please try again.',
  onDone,
  onTryAgain
}: TransactionProcessingScreenProps) => {
  if (status === 'pending') {
    return (
      <div className='flex flex-col items-center gap-4 py-6 text-center'>
        <FontAwesomeIcon
          icon={faSpinner}
          spin
          className='h-10 w-10 text-brand'
        />
        <div>
          <p className='font-semibold text-neutral-100'>No action required!</p>
          <p className='text-sm text-neutral-400'>
            Your transaction is now processing...
          </p>
        </div>
        <p className='text-xs text-neutral-500'>
          You don&apos;t have to keep this open while your transaction is
          processing.
        </p>
        <Button
          className='mt-2 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
          dataTestId={DataTestIdsEnum.transactionDoneBtn}
          onClick={onDone}
          type='button'
        >
          Done
        </Button>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className='flex flex-col items-center gap-4 py-6 text-center'>
        <FontAwesomeIcon
          icon={faCircleCheck}
          className='h-10 w-10 text-success-400'
        />
        <p className='text-sm text-neutral-200'>{successMessage}</p>
        <Button
          className='mt-2 w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
          dataTestId={DataTestIdsEnum.transactionDoneBtn}
          onClick={onDone}
          type='button'
        >
          Done
        </Button>
      </div>
    );
  }

  if (status === 'fail') {
    return (
      <div className='flex flex-col items-center gap-4 py-6 text-center'>
        <FontAwesomeIcon
          icon={faCircleXmark}
          className='h-10 w-10 text-danger-400'
        />
        <p className='text-sm text-neutral-200'>{failMessage}</p>
        <div className='flex w-full gap-2'>
          <Button
            className='flex-1 rounded-low border border-neutral-700 py-2.5 text-sm font-semibold text-neutral-300'
            dataTestId={DataTestIdsEnum.transactionDoneBtn}
            onClick={onDone}
            type='button'
          >
            Close
          </Button>
          <Button
            className='flex-1 rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900'
            dataTestId={DataTestIdsEnum.transactionTryAgainBtn}
            onClick={onTryAgain}
            type='button'
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return null;
};
