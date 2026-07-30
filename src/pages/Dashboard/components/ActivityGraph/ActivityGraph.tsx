import { faRocket } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface ActivityGraphProps {
  hasBalance: boolean;
}

// No historical-balance API exists yet to plot a real curve. Rather than
// fabricate one, this mirrors the reference's two observed states: a flat
// line with the rocket near the start when the account is empty, and a
// rising line ending in the rocket when it has a balance.
export const ActivityGraph = ({ hasBalance }: ActivityGraphProps) => (
  <div className='relative mt-4 h-16 w-full'>
    {hasBalance ? (
      <svg
        viewBox='0 0 100 40'
        preserveAspectRatio='none'
        className='h-full w-full'
      >
        <polyline
          points='0,36 100,4'
          fill='none'
          stroke='rgb(35 247 221)'
          strokeWidth='1'
          vectorEffect='non-scaling-stroke'
        />
      </svg>
    ) : (
      <div className='absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-brand' />
    )}
    <FontAwesomeIcon
      icon={faRocket}
      className={
        hasBalance
          ? 'absolute right-0 top-0 h-4 w-4 -rotate-45 text-brand'
          : 'absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 -rotate-45 text-brand'
      }
    />
  </div>
);
