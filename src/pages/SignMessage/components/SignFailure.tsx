import { faCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export const SignFailure = ({ errorMessage }: { errorMessage?: string }) => {
  return (
    <div className='flex flex-col items-center gap-4 text-center'>
      <FontAwesomeIcon
        icon={faCircleXmark}
        className='h-10 w-10 text-danger-400'
      />
      <p className='text-lg font-semibold text-neutral-100'>
        Message could not be signed
      </p>
      <p className='text-sm text-neutral-500'>Reason: {errorMessage ?? '-'}</p>
    </div>
  );
};
