import { useLocation, useNavigate } from 'react-router-dom';
import { MxLink } from 'components/MxLink';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { useDelegatedStake } from '../../hooks';
import { CanopyPanel, canopyPanelLinkClassName } from '../CanopyPanel';

// "Canopy Dashboard" Staking panel (canopy-dashboard-dev-spec.md §4.8):
// real 3-way branch on account balance + staked amount. The previous
// version had ZERO branching logic at all -- a permanently `disabled`
// button ("Coming in a later phase") -- so this isn't "un-reintroducing a
// bug" (the spec's own framing), it's genuinely new logic built for the
// first time.
export const StakingCTA = () => {
  const { network } = useGetNetworkConfig();
  const { account } = useGetAccountInfo();
  const { totalStakeEgld, apy, isExtremeApy, isLoading } = useDelegatedStake();
  const navigate = useNavigate();
  const location = useLocation();

  const balanceNumber = parseFloat(
    formatAmount({
      input: account.balance,
      decimals: network.decimals ? Number(network.decimals) : 18,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );
  const hasStake = totalStakeEgld.isGreaterThan(0);

  // /buy is a tool-modal route (background-location overlay, same pattern
  // as Send/Receive/Swap) -- must not use a plain MxLink or it would
  // navigate away from the dashboard instead of opening as an overlay.
  const openBuy = () =>
    navigate(RouteNamesEnum.buy, { state: { backgroundLocation: location } });

  return (
    <CanopyPanel
      title='Staking'
      className='flex flex-1 flex-col'
      headerAction={
        <MxLink to={RouteNamesEnum.stake} className={canopyPanelLinkClassName}>
          Open →
        </MxLink>
      }
    >
      <div className='flex flex-1 flex-col justify-center p-[22px]'>
        {isLoading ? null : hasStake ? (
          <>
            <p className='mb-3 text-[12.5px] leading-[1.6] text-canopy-offDim'>
              Staking your {network.egldLabel} earns rewards and helps secure
              the Dharitri Network.
            </p>
            <p className='mb-1 text-[11.5px] text-canopy-offDim'>
              Currently staked
            </p>
            <p className='mb-1 text-lg font-medium text-canopy-off'>
              {totalStakeEgld.toFixed(4)} {network.egldLabel}
            </p>
            {apy && (
              <div className='mb-4'>
                <div className='flex items-baseline gap-2'>
                  <span className='text-2xl font-semibold text-brand-light'>
                    {apy}%
                  </span>
                  <span className='font-canopyMono text-xs text-canopy-offDim'>
                    est. APY
                  </span>
                </div>
                {isExtremeApy && (
                  <p className='mt-1 text-[11px] leading-snug text-canopy-offDim'>
                    Elevated due to low staking participation on this network.
                  </p>
                )}
              </div>
            )}
            {/* The spec explicitly leaves this state's exact treatment
                undefined ("TBD with product, not covered by the current
                prototype") -- routing to the same /stake destination as the
                "Stake REWA" case below is a reasonable minimal
                implementation, not a final design, and is called out here
                as pending product sign-off. */}
            <MxLink
              to={RouteNamesEnum.stake}
              className='w-fit rounded-full bg-brand px-4 py-2 text-[13px] font-medium text-neutral-900 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2'
            >
              Manage
            </MxLink>
          </>
        ) : (
          <>
            <p className='mb-3 text-[12.5px] leading-[1.6] text-canopy-offDim'>
              Staking your {network.egldLabel} earns rewards and helps secure
              the Dharitri Network.
            </p>
            {apy && (
              <div className='mb-4'>
                <div className='flex items-baseline gap-2'>
                  <span className='text-2xl font-semibold text-brand-light'>
                    {apy}%
                  </span>
                  <span className='font-canopyMono text-xs text-canopy-offDim'>
                    est. APY
                  </span>
                </div>
                {isExtremeApy && (
                  <p className='mt-1 text-[11px] leading-snug text-canopy-offDim'>
                    Elevated due to low staking participation on this network.
                  </p>
                )}
              </div>
            )}
            {balanceNumber === 0 ? (
              <button
                type='button'
                onClick={openBuy}
                className='w-fit rounded-full bg-brand px-4 py-2 text-[13px] font-medium text-neutral-900 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2'
              >
                Buy {network.egldLabel}
              </button>
            ) : (
              <MxLink
                to={RouteNamesEnum.stake}
                className='w-fit rounded-full bg-brand px-4 py-2 text-[13px] font-medium text-neutral-900 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2'
              >
                Stake {network.egldLabel}
              </MxLink>
            )}
          </>
        )}
      </div>
    </CanopyPanel>
  );
};
