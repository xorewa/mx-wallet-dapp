import { useLocation, useNavigate } from 'react-router-dom';
import { MxLink } from 'components/MxLink';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { useDelegatedStake } from '../../hooks';
import { CanopyPanel, canopyPanelPillClassName } from '../CanopyPanel';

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
        <MxLink to={RouteNamesEnum.stake} className={canopyPanelPillClassName}>
          Open Dashboard
        </MxLink>
      }
    >
      <div className='flex flex-1 flex-col justify-center p-[22px]'>
        {isLoading ? null : hasStake ? (
          <>
            <p className='mb-1 text-[11.5px] text-canopy-offDim'>
              Currently staked
            </p>
            <p className='mb-1 text-lg font-medium text-canopy-off'>
              {totalStakeEgld.toFixed(4)} {network.egldLabel}
            </p>
            {apy && (
              <div className='mb-4'>
                <p className='text-xs text-canopy-offDim'>
                  Earning up to {apy}% APY
                </p>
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
              className='w-fit rounded-full border border-canopy-forest bg-canopy-forest/10 px-4 py-2 text-[13px] text-canopy-forest transition-colors hover:bg-canopy-forest/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
            >
              Manage
            </MxLink>
          </>
        ) : (
          <>
            <p className='mb-4 text-[12.5px] leading-[1.6] text-canopy-offDim'>
              By staking your {network.egldLabel} you earn rewards and help keep
              the Dharitri Network secure.
            </p>
            {balanceNumber === 0 ? (
              <button
                type='button'
                onClick={openBuy}
                className='w-fit rounded-full border border-canopy-forest bg-canopy-forest px-4 py-2 text-[13px] font-medium text-canopy-bg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-forest'
              >
                Buy {network.egldLabel}
              </button>
            ) : (
              <MxLink
                to={RouteNamesEnum.stake}
                className='w-fit rounded-full border border-canopy-forest bg-canopy-forest px-4 py-2 text-[13px] font-medium text-canopy-bg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-forest'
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
