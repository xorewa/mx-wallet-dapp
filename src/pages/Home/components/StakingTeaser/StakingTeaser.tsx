import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants';
import { useGetEconomicsQuery } from 'redux/endpoints';
import { isExtremeApr } from 'utils/misc';

const formatNumber = (value: number | undefined, digits = 0) =>
  value === undefined
    ? '—'
    : value.toLocaleString('en-US', { maximumFractionDigits: digits });

// The previous version of this component hit a hardcoded, MultiversX-wide
// marketing endpoint (tools.multiversx.com/growth-api/...) that always
// reported MultiversX-mainnet figures regardless of which chain this wallet
// is actually pointed at -- actively misleading on a Dharitri-branded
// product. Replaced with useGetEconomicsQuery, the same real, per-network
// endpoint (baseApr/staked/circulatingSupply) that already powers the
// Dashboard's CanopyStatRow/StakingCTA -- no invented numbers, and if this
// network's economics data isn't available the figures simply show '—'
// rather than fabricating a value.
export const StakingTeaser = () => {
  const { network } = useGetNetworkConfig();
  const { data: economics } = useGetEconomicsQuery();
  const aprPercent =
    economics?.baseApr !== undefined ? economics.baseApr * 100 : undefined;

  return (
    <div className='flex flex-col gap-6 rounded-xl border border-canopy-line bg-canopy-bg2 p-8'>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
        <p className='max-w-md text-[15px] text-canopy-off'>
          Your {network.egldLabel} earns rewards while staked, because the
          network puts it to work securing the chain.
        </p>
        <MxLink
          to={RouteNamesEnum.stake}
          className='flex h-fit w-fit items-center gap-2 text-[13px] font-medium text-canopy-gold hover:underline'
        >
          Stake {network.egldLabel}
          <FontAwesomeIcon icon={faArrowRight} className='h-3 w-3' />
        </MxLink>
      </div>

      <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
        <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3 px-4 py-3.5'>
          <p className='text-[19px] font-semibold text-canopy-off'>
            {formatNumber(economics?.circulatingSupply)} {network.egldLabel}
          </p>
          <p className='mt-1 font-canopyMono text-[10.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
            Circulating Supply
          </p>
        </div>
        <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3 px-4 py-3.5'>
          <p className='text-[19px] font-semibold text-canopy-off'>
            {formatNumber(economics?.staked)} {network.egldLabel}
          </p>
          <p className='mt-1 font-canopyMono text-[10.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
            Total Staked
          </p>
        </div>
        <div className='rounded-[8px] border border-canopy-line bg-canopy-bg3 px-4 py-3.5'>
          <p className='text-[19px] font-semibold text-canopy-gold'>
            {aprPercent !== undefined ? `${aprPercent.toFixed(2)}%` : '—'}
          </p>
          <p className='mt-1 font-canopyMono text-[10.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
            Average APR
          </p>
          {isExtremeApr(aprPercent) && (
            <p className='mt-1.5 text-[10.5px] leading-snug text-canopy-offDim'>
              Elevated due to low staking participation on this network.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
