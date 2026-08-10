import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface CanopyEmptyStateProps {
  headline: string;
  description: string;
}

// "Canopy Dashboard" shared empty state (canopy-dashboard-dev-spec.md §4.7):
// headline + description split (the old EmptyState rendered a single
// combined line). Copy is passed in by each widget unchanged -- verified
// against the spec's exact-copy table before this component existed, no
// wording changed here. The old EmptyState's "View All" button is dropped:
// it was a permanently-disabled stub left over from before the real
// Tokens/NFTs/Transactions "View All" pages existed; each widget already
// renders its own real "View All" link (or a primary CTA like "Issue
// Token") when there's somewhere real to go, so this doesn't lose anything.
export const CanopyEmptyState = ({
  headline,
  description
}: CanopyEmptyStateProps) => (
  <div className='flex flex-col items-center gap-4 px-6 py-14 text-center font-canopySans'>
    <span className='flex h-9 w-9 items-center justify-center rounded-full border border-canopy-lineStrong text-canopy-offDim'>
      <FontAwesomeIcon icon={faCircleInfo} className='h-3.5 w-3.5' />
    </span>
    <div>
      <strong className='block text-[14.5px] font-medium text-canopy-off'>
        {headline}
      </strong>
      <span className='mt-1.5 block text-[12.5px] text-canopy-offDim'>
        {description}
      </span>
    </div>
  </div>
);
