import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetNodesCountQuery } from 'redux/endpoints';
import { useStakedAmount } from '../../hooks';
import { CanopyPanel, canopyPanelPillClassName } from '../CanopyPanel';

// "Canopy Dashboard" Validators panel (canopy-dashboard-dev-spec.md §4.9).
// "Active Validators" previously showed useGetNodesByOwnerQuery(address)'s
// length -- the user's OWN node count -- mislabeled as the network-wide
// figure. Fixed to the real network-wide eligible count via
// useGetNodesCountQuery({status:'eligible'}), the same real endpoint
// src/pages/ValidatorDashboard/ValidatorDashboard.tsx already uses
// correctly for this exact stat. "Your Validator Stake" and APY were
// already real; now sourced from the shared useStakedAmount hook instead
// of a second copy-pasted calculation.
export const ValidatorsCard = () => {
  const {
    network: { egldLabel }
  } = useGetNetworkConfig();
  const { data: eligibleCount } = useGetNodesCountQuery({
    status: 'eligible'
  });
  const { totalStakeEgld, totalStakeFiat, apy, isExtremeApy } =
    useStakedAmount();

  return (
    <CanopyPanel
      title='Validators'
      className='flex flex-1 flex-col'
      headerAction={
        <MxLink
          to={RouteNamesEnum.validate}
          className={canopyPanelPillClassName}
        >
          Open Dashboard
        </MxLink>
      }
    >
      <div className='flex flex-1 flex-col justify-center gap-3.5 p-[18px] sm:flex-row'>
        <div className='flex-1 rounded-[10px] border border-canopy-line bg-canopy-bg3 px-4.5 py-4'>
          <p className='mb-1.5 text-[11.5px] text-canopy-offDim'>
            Active Validators
          </p>
          <p className='text-[15px] font-medium text-canopy-off'>
            {eligibleCount ?? '—'} Nodes
          </p>
          {apy && (
            <p className='mt-0.5 text-[11px] text-canopy-offDim'>
              Up to {apy}% APY
            </p>
          )}
          {isExtremeApy && (
            <p className='mt-0.5 text-[10px] leading-snug text-canopy-offDim'>
              Elevated due to low staking participation on this network.
            </p>
          )}
        </div>
        <div className='flex-1 rounded-[10px] border border-canopy-line bg-canopy-bg3 px-4.5 py-4'>
          <p className='mb-1.5 text-[11.5px] text-canopy-offDim'>
            Your Validator Stake
          </p>
          <p className='text-[15px] font-medium text-canopy-off'>
            {totalStakeEgld.toFixed(4)} {egldLabel}
          </p>
          <p className='mt-0.5 text-[11px] text-canopy-offDim'>
            ≈ ${totalStakeFiat ? totalStakeFiat.toFixed(2) : '0.00'}
          </p>
        </div>
      </div>
    </CanopyPanel>
  );
};
