import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery } from 'redux/endpoints';

const formatNumber = (value: number | undefined, digits = 0) =>
  value === undefined
    ? '—'
    : value.toLocaleString('en-US', { maximumFractionDigits: digits });

export const StakingTeaser = () => {
  const { network } = useGetNetworkConfig();
  const { data: economics } = useGetEconomicsQuery();

  return (
    <div className='grid grid-cols-1 gap-6 rounded-medium bg-neutral-900 p-8 lg:grid-cols-2'>
      <div className='flex flex-col justify-center gap-4'>
        <p className='text-lg text-neutral-200'>
          <span className='font-semibold text-neutral-100'>
            The reason your crypto earns rewards while staked is because the
            blockchain puts it to work.
          </span>{' '}
          Your crypto, if you choose to stake it, becomes part of that.
        </p>
        <MxLink
          to={RouteNamesEnum.stake}
          className='flex w-fit items-center gap-2 text-sm text-brand hover:underline'
        >
          Learn more about staking
          <FontAwesomeIcon icon={faArrowRight} className='h-3 w-3' />
        </MxLink>
      </div>

      <div className='flex flex-col gap-4'>
        <div className='rounded-low bg-neutral-950 p-4'>
          <p className='text-xs text-neutral-500'>Current Total Staked</p>
          <p className='text-2xl font-semibold text-neutral-100'>
            {formatNumber(economics?.staked)} {network.egldLabel}
          </p>
        </div>
        <div className='grid grid-cols-2 gap-3'>
          <div className='rounded-low bg-neutral-950 p-4'>
            <p className='text-xs text-neutral-500'>Circulating Supply</p>
            <p className='text-sm font-semibold text-neutral-100'>
              {formatNumber(economics?.circulatingSupply)} {network.egldLabel}
            </p>
          </div>
          <div className='rounded-low bg-neutral-950 p-4'>
            <p className='text-xs text-neutral-500'>Average APR</p>
            <p className='text-sm font-semibold text-neutral-100'>
              {economics?.apr !== undefined
                ? `${(economics.apr * 100).toFixed(2)}%`
                : '—'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
