import { useState } from 'react';
import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { useGetEconomicsQuery } from 'redux/endpoints';
import { useDelegatedStake } from '../../hooks';

const formatUsd = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

// "Canopy Dashboard" stat row (canopy-dashboard-dev-spec.md §4.6):
// Available/Staked reuse the exact same real balance and useDelegatedStake
// (real delegation positions total, not node ownership -- see that hook's
// own comment) calculations as the hero and Staking panel -- this also
// fixes the old DashboardHero's "Staked" stat, which was hardcoded to the
// literal string "0" even though the real computation existed two files
// away. "Other Tokens" has no existing aggregate-value data source
// anywhere in this app (checked) -- shows 0.00 (matching Available/Staked's
// own layout) with a tooltip explaining why, rather than a bare
// "Unavailable" state, per product direction.
export const CanopyStatRow = () => {
  const { network } = useGetNetworkConfig();
  const { account } = useGetAccountInfo();
  const { data: economics } = useGetEconomicsQuery();
  const { totalStakeEgld, totalStakeFiat } = useDelegatedStake();
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const balanceNumber = parseFloat(
    formatAmount({
      input: account.balance,
      decimals: network.decimals ? Number(network.decimals) : 18,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );
  const price = economics?.price ?? 0;
  const availableFiat = balanceNumber * price;

  return (
    <div className='mb-[22px] grid grid-cols-1 gap-4 font-canopySans sm:grid-cols-3'>
      <div className='rounded-xl border border-canopy-line bg-canopy-bg2 px-5 py-[18px]'>
        <p className='mb-2 text-[11.5px] text-canopy-offDim'>
          Available {network.egldLabel}
        </p>
        <p className='mb-0.5 text-[19px] font-medium text-canopy-off'>
          {balanceNumber.toLocaleString('en-US', { maximumFractionDigits: 4 })}
        </p>
        <p className='text-[11.5px] text-canopy-offDim'>
          ≈ {formatUsd(availableFiat)}
        </p>
      </div>
      <div className='rounded-xl border border-canopy-line bg-canopy-bg2 px-5 py-[18px]'>
        <p className='mb-2 text-[11.5px] text-canopy-offDim'>
          Staked {network.egldLabel}
        </p>
        <p className='mb-0.5 text-[19px] font-medium text-canopy-off'>
          {totalStakeEgld.toFixed(4)}
        </p>
        <p className='text-[11.5px] text-canopy-offDim'>
          ≈ {formatUsd(totalStakeFiat?.toNumber() ?? 0)}
        </p>
      </div>
      <div className='relative rounded-xl border border-canopy-line bg-canopy-bg2 px-5 py-[18px]'>
        <p className='mb-2 flex items-center gap-1.5 text-[11.5px] text-canopy-offDim'>
          Other Tokens
          <button
            type='button'
            aria-label='What counts as Other Tokens'
            onMouseEnter={() => setTooltipOpen(true)}
            onMouseLeave={() => setTooltipOpen(false)}
            onFocus={() => setTooltipOpen(true)}
            onBlur={() => setTooltipOpen(false)}
            className='text-canopy-offDim opacity-60 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
          >
            <FontAwesomeIcon icon={faCircleInfo} className='h-3 w-3' />
          </button>
          {tooltipOpen && (
            <span
              role='tooltip'
              className='absolute left-0 top-full z-10 mt-2 w-56 rounded-[8px] border border-canopy-lineStrong bg-canopy-bg3 px-3 py-2 text-[11px] font-normal normal-case text-canopy-offDim shadow-lg'
            >
              Tokens without a live USD price feed aren&apos;t included in this
              total.
            </span>
          )}
        </p>
        <p className='mb-0.5 text-[19px] font-medium text-canopy-off'>0.00</p>
        <p className='text-[11.5px] text-canopy-offDim'>≈ {formatUsd(0)}</p>
      </div>
    </div>
  );
};
