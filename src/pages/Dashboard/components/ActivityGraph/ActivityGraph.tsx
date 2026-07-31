import { useMemo } from 'react';
import { faRocket } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useGetAccount } from 'lib/sdkDapp';
import { useGetAccountBalanceHistoryQuery } from 'redux/endpoints';

interface ActivityGraphProps {
  hasBalance: boolean;
}

const VIEW_WIDTH = 100;
// The reference's line sits in a narrow, gentle band rather than swinging
// across the full height — real fluctuations here are often just 1-2% of
// balance, so a full min-max stretch (top-to-bottom) reads as an exaggerated
// zigzag. Keep the same 40-unit viewBox but confine the line to its middle
// third, matching that subtler look.
const VIEW_TOP = 14;
const VIEW_BOTTOM = 26;

export const ActivityGraph = ({ hasBalance }: ActivityGraphProps) => {
  const { address } = useGetAccount();
  const { data: history } = useGetAccountBalanceHistoryQuery(address, {
    skip: !hasBalance
  });

  const points = useMemo(() => {
    if (!history || history.length < 2) {
      return null;
    }

    // The API returns newest-first — plot chronologically (oldest to newest,
    // left to right).
    const chronological = [...history].reverse();
    const balances = chronological.map((entry) => Number(entry.balance));
    const minBalance = Math.min(...balances);
    const maxBalance = Math.max(...balances);
    const balanceRange = maxBalance - minBalance || 1;
    const timestamps = chronological.map((entry) => entry.timestamp);
    const minTime = Math.min(...timestamps);
    const maxTime = Math.max(...timestamps);
    const timeRange = maxTime - minTime || 1;

    return chronological.map((entry) => {
      const x = ((entry.timestamp - minTime) / timeRange) * VIEW_WIDTH;
      const y =
        VIEW_BOTTOM -
        ((Number(entry.balance) - minBalance) / balanceRange) *
          (VIEW_BOTTOM - VIEW_TOP);
      return { x, y };
    });
  }, [history]);

  const lastPoint = points?.[points.length - 1];

  return (
    <div className='relative mt-4 h-16 w-full'>
      {points ? (
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} 40`}
          preserveAspectRatio='none'
          className='h-full w-full'
        >
          <polyline
            points={points.map((point) => `${point.x},${point.y}`).join(' ')}
            fill='none'
            stroke='rgb(35 247 221)'
            strokeWidth='2.5'
            strokeLinecap='round'
            strokeLinejoin='round'
            vectorEffect='non-scaling-stroke'
          />
        </svg>
      ) : hasBalance ? (
        <svg
          viewBox='0 0 100 40'
          preserveAspectRatio='none'
          className='h-full w-full'
        >
          <polyline
            points='0,36 100,4'
            fill='none'
            stroke='rgb(35 247 221)'
            strokeWidth='2.5'
            strokeLinecap='round'
            strokeLinejoin='round'
            vectorEffect='non-scaling-stroke'
          />
        </svg>
      ) : (
        <div className='absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-brand' />
      )}
      <FontAwesomeIcon
        icon={faRocket}
        className='absolute h-4 w-4 text-brand'
        style={
          lastPoint
            ? {
                left: `${lastPoint.x}%`,
                top: `${(lastPoint.y / 40) * 100}%`,
                transform: 'translate(-50%, -50%) rotate(-45deg)'
              }
            : hasBalance
            ? { right: 0, top: 0, transform: 'rotate(-45deg)' }
            : {
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%) rotate(-45deg)'
              }
        }
      />
    </div>
  );
};
