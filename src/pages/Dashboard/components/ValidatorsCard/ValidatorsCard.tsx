import { MxLink } from 'components/MxLink';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetNodesCountQuery } from 'redux/endpoints';
import { useStakedAmount } from '../../hooks';
import { CanopyPanel, canopyPanelLinkClassName } from '../CanopyPanel';

// "Canopy Dashboard" Validators panel (canopy-dashboard-dev-spec.md §4.9).
// "Active Validators" previously showed useGetNodesByOwnerQuery(address)'s
// length -- the user's OWN node count -- mislabeled as the network-wide
// figure. Fixed to the real network-wide eligible count via
// useGetNodesCountQuery({status:'eligible'}), the same real endpoint
// src/pages/ValidatorDashboard/ValidatorDashboard.tsx already uses
// correctly for this exact stat. "Your stake" was already real; now
// sourced from the shared useStakedAmount hook instead of a second
// copy-pasted calculation. APY/fiat dropped from this specific card --
// APY already lives one panel up in Staking, so repeating it here doubled
// up; this panel's job is just "how big is the validator set, and am I in
// it", matching the refined mockup's plain two-stat strip.
export const ValidatorsCard = () => {
  const {
    network: { egldLabel }
  } = useGetNetworkConfig();
  const { data: eligibleCount } = useGetNodesCountQuery({
    status: 'eligible'
  });
  const { totalStakeEgld } = useStakedAmount();

  return (
    <CanopyPanel
      title='Validators'
      headerAction={
        <MxLink
          to={RouteNamesEnum.validate}
          className={canopyPanelLinkClassName}
        >
          Open →
        </MxLink>
      }
    >
      <div className='grid grid-cols-2 border-t border-canopy-line'>
        <div className='px-5 py-3.5'>
          <p className='mb-1 font-canopyMono text-[11px] uppercase text-canopy-offDim'>
            Active
          </p>
          <p className='text-[15px] font-medium text-canopy-off'>
            {eligibleCount ?? '—'} nodes
          </p>
        </div>
        <div className='border-l border-canopy-line px-5 py-3.5'>
          <p className='mb-1 font-canopyMono text-[11px] uppercase text-canopy-offDim'>
            Your stake
          </p>
          <p className='text-[15px] font-medium text-canopy-off'>
            {totalStakeEgld.toFixed(4)}{' '}
            <span className='text-canopy-offDim'>{egldLabel}</span>
          </p>
        </div>
      </div>
    </CanopyPanel>
  );
};
