import { useMemo, useState } from 'react';
import {
  faArrowDown,
  faArrowRight,
  faArrowUp,
  faRotateRight
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Dropdown, DropdownOption } from 'components/Dropdown';
import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetStakingWidgetQuery } from 'redux/endpoints';
import { getChartPoints, getStakingDelta } from './helpers';

const VIEW_WIDTH = 100;
const VIEW_HEIGHT = 40;

type PeriodKey = '7d' | '30d' | 'all';

const PERIOD_OPTIONS: DropdownOption[] = [
  { label: 'Last Week', value: '7d' },
  { label: 'Last Month', value: '30d' },
  { label: 'All Time', value: 'all' }
];

const formatNumber = (value: number | undefined, digits = 0) =>
  value === undefined
    ? '—'
    : value.toLocaleString('en-US', { maximumFractionDigits: digits });

export const StakingTeaser = () => {
  const { network } = useGetNetworkConfig();
  const [period, setPeriod] = useState<PeriodKey>('7d');
  const { data: staking, isFetching, refetch } = useGetStakingWidgetQuery();

  const history =
    period === '7d'
      ? staking?.totalStaked7d
      : period === '30d'
      ? staking?.totalStaked30d
      : staking?.totalStakedAll;

  const chartPoints = useMemo(
    () =>
      history && history.length >= 2
        ? getChartPoints(history, VIEW_WIDTH, VIEW_HEIGHT)
        : null,
    [history]
  );

  const delta = useMemo(() => getStakingDelta(history), [history]);

  const handlePeriodSelect = (option: DropdownOption) =>
    setPeriod(option.value as PeriodKey);

  return (
    <div className='flex flex-col gap-6 rounded-medium bg-neutral-900 p-8'>
      <div className='flex flex-col gap-4 lg:flex-row lg:justify-between'>
        <p className='max-w-md text-lg text-neutral-200'>
          <span className='font-semibold text-neutral-100'>
            The reason your crypto earns rewards while staked is because the
            blockchain puts it to work.
          </span>{' '}
          Your crypto, if you choose to stake it, becomes part of that.
        </p>
        <MxLink
          to={RouteNamesEnum.stake}
          className='flex h-fit w-fit items-center gap-2 text-sm text-brand hover:underline'
        >
          Learn more about staking
          <FontAwesomeIcon icon={faArrowRight} className='h-3 w-3' />
        </MxLink>
      </div>

      <div className='rounded-low bg-neutral-950 p-6'>
        <div className='flex items-start justify-between'>
          <button
            type='button'
            onClick={() => refetch()}
            aria-label='Refresh'
            disabled={isFetching}
            className='text-neutral-500 hover:text-neutral-300 disabled:opacity-50'
          >
            <FontAwesomeIcon
              icon={faRotateRight}
              className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
            />
          </button>

          <div className='flex flex-col items-center gap-1 text-center'>
            <p className='text-xs text-neutral-500'>Current Total Staked</p>
            <p className='text-3xl font-semibold text-brand'>
              {formatNumber(staking?.totalStaked)} {network.egldLabel}
            </p>
            {delta && (
              <div className='flex items-center gap-2 text-xs'>
                <span
                  className={
                    delta.isUp ? 'text-success-400' : 'text-neutral-400'
                  }
                >
                  {delta.isUp ? '+' : ''}
                  {formatNumber(delta.change)} {network.egldLabel}
                </span>
                <span
                  className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                    delta.isUp
                      ? 'bg-success-950 text-success-400'
                      : 'bg-danger-950 text-danger-400'
                  }`}
                >
                  <FontAwesomeIcon
                    icon={delta.isUp ? faArrowUp : faArrowDown}
                    className='h-2.5 w-2.5'
                  />
                  {Math.abs(delta.percent).toFixed(2)}%
                </span>
              </div>
            )}
          </div>

          <Dropdown
            initialOption={
              PERIOD_OPTIONS.find((o) => o.value === period) ??
              PERIOD_OPTIONS[0]
            }
            options={PERIOD_OPTIONS}
            onSelectOption={handlePeriodSelect}
          />
        </div>

        <div className='mt-4 h-40 w-full'>
          {chartPoints ? (
            <svg
              viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
              preserveAspectRatio='none'
              className='h-full w-full'
            >
              <polyline
                points={chartPoints
                  .map((point) => `${point.x},${point.y}`)
                  .join(' ')}
                fill='none'
                stroke='rgb(82 196 138)'
                strokeWidth='1.5'
                strokeLinecap='round'
                strokeLinejoin='round'
                vectorEffect='non-scaling-stroke'
              />
            </svg>
          ) : (
            <div className='flex h-full items-center justify-center text-xs text-neutral-600'>
              {isFetching ? 'Loading…' : 'No data available'}
            </div>
          )}
        </div>

        <div className='mt-4 grid grid-cols-3 gap-3'>
          <div className='rounded-low bg-neutral-900 p-4'>
            <p className='text-xs text-neutral-500'>Circulating Supply</p>
            <p className='text-sm font-semibold text-neutral-100'>
              {formatNumber(staking?.circulatingSupply)} {network.egldLabel}
            </p>
          </div>
          <div className='rounded-low bg-neutral-900 p-4'>
            <p className='text-xs text-neutral-500'>Users Staking</p>
            <p className='text-sm font-semibold text-neutral-100'>
              {formatNumber(staking?.usersStaking)}
            </p>
          </div>
          <div className='rounded-low bg-neutral-900 p-4'>
            <p className='text-xs text-neutral-500'>Average APR</p>
            <p className='text-sm font-semibold text-neutral-100'>
              {staking?.averageAPR !== undefined
                ? `${(staking.averageAPR * 100).toFixed(2)}%`
                : '—'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
