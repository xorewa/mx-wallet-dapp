import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface EmptyStateProps {
  text: string;
  showViewAll?: boolean;
}

// "View All" is disabled: the full Tokens/NFTs/Transactions pages this
// would link to are Phase 3 work, not built yet.
export const EmptyState = ({ text, showViewAll = true }: EmptyStateProps) => (
  <div className='flex flex-col items-center gap-2 py-6 text-center'>
    <FontAwesomeIcon icon={faCircleInfo} className='h-4 w-4 text-neutral-500' />
    <p className='text-sm text-neutral-500'>{text}</p>
    {showViewAll && (
      <button
        type='button'
        disabled
        title='Coming in a later phase'
        className='mt-1 text-xs text-neutral-600 cursor-not-allowed'
      >
        View All
      </button>
    )}
  </div>
);
