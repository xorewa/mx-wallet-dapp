import { useGetNetworkConfig } from 'lib/sdkDapp';
import {
  useGetNetworkStatsQuery,
  useGetNodesCountQuery,
  useGetTokensCountQuery
} from 'redux/endpoints';

const formatNumber = (value: number | undefined) =>
  value === undefined ? '—' : value.toLocaleString('en-US');

// "Canopy Landing" hero stat row: real, live network data via the same
// RootApi/getBaseURL() plumbing as NetworkPulsePanel (Unlock screen) --
// styled as a hairline-divided grid to match that component's visual
// pattern, rather than inventing a fourth bespoke stat-card style across
// the three Canopy screens. The old MultiversX marketing paragraph + link
// to multiversx.com is dropped entirely, not just restyled.
//
// 4th stat is validator count (status=eligible), not application count --
// same query the Validator Dashboard already uses and has verified against
// the reference wallet's "Active Validators" figure. A wallet's audience
// cares about who secures the chain, not how many dApps exist.
export const NetworkStatsPanel = () => {
  const {
    network: { name: networkName }
  } = useGetNetworkConfig();
  const { data: stats } = useGetNetworkStatsQuery();
  const { data: tokensCount } = useGetTokensCountQuery();
  const { data: validatorsCount } = useGetNodesCountQuery({
    status: 'eligible'
  });

  const items = [
    { label: 'Transactions', value: formatNumber(stats?.transactions) },
    { label: 'Accounts', value: formatNumber(stats?.accounts) },
    { label: 'Tokens Issued', value: formatNumber(tokensCount) },
    { label: 'Validators', value: formatNumber(validatorsCount) }
  ];

  return (
    <div>
      <div className='grid grid-cols-2 divide-y divide-canopy-line overflow-hidden rounded-xl border border-canopy-line bg-canopy-bg2 sm:grid-cols-4 sm:divide-y-0 sm:divide-x'>
        {items.map((item) => (
          <div key={item.label} className='px-5 py-[18px]'>
            <p className='text-[19px] font-semibold text-canopy-off'>
              {item.value}
            </p>
            <p className='mt-1 font-canopyMono text-[10.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
              {item.label}
            </p>
          </div>
        ))}
      </div>
      <p className='mt-2 font-canopyMono text-[11px] text-canopy-offDim'>
        Live from the {networkName} API
      </p>
    </div>
  );
};
