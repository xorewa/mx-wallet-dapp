import {
  useGetNetworkStatsQuery,
  useGetNodesCountQuery,
  useGetRoundDurationQuery
} from 'redux/endpoints';

const formatCompact = (value: number | undefined) =>
  value === undefined
    ? '—'
    : Intl.NumberFormat('en-US', {
        notation: 'compact',
        maximumFractionDigits: 2
      }).format(value);

// "Canopy Split" 3rd panel (replaces the earlier stock-photo treatment):
// real, live network data from the active network's own API -- same
// RootApi/getBaseURL() plumbing and endpoints already used elsewhere in this
// app (NetworkStatsPanel on Home, Validator Dashboard), not fabricated
// numbers. The "Live" dot only renders once the primary query has actually
// returned data, so it never claims real-time freshness it doesn't have.
export const NetworkPulsePanel = () => {
  const { data: stats, isSuccess: statsLoaded } = useGetNetworkStatsQuery();
  const { data: eligibleValidators } = useGetNodesCountQuery({
    status: 'eligible'
  });
  const { data: roundDurationMs } = useGetRoundDurationQuery();

  const blockTime =
    roundDurationMs === undefined
      ? '—'
      : `${(roundDurationMs / 1000).toFixed(1)}s`;

  return (
    <div className='flex h-full flex-col gap-8 overflow-y-auto px-7 py-9 font-canopySans min-[1280px]:px-9'>
      <div className='flex items-center justify-between'>
        <span className='font-canopyMono text-[11px] uppercase tracking-[0.11em] text-canopy-offDim'>
          Network Pulse
        </span>
        {statsLoaded && (
          <span className='flex items-center gap-1.5 font-canopyMono text-[10px] uppercase tracking-[0.05em] text-canopy-forest'>
            <span className='h-1.5 w-1.5 rounded-full bg-canopy-forest' />
            Live
          </span>
        )}
      </div>

      <div className='grid grid-cols-3 gap-2.5'>
        <div className='rounded-[8px] border border-canopy-line px-3 py-3.5'>
          <div className='text-[19px] font-semibold text-canopy-off'>
            {formatCompact(stats?.blocks)}
          </div>
          <div className='mt-1 font-canopyMono text-[9.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
            Block Height
          </div>
        </div>
        <div className='rounded-[8px] border border-canopy-line px-3 py-3.5'>
          <div className='text-[19px] font-semibold text-canopy-off'>
            {formatCompact(eligibleValidators)}
          </div>
          <div className='mt-1 font-canopyMono text-[9.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
            Validators
          </div>
        </div>
        <div className='rounded-[8px] border border-canopy-line px-3 py-3.5'>
          <div className='text-[19px] font-semibold text-canopy-off'>
            {blockTime}
          </div>
          <div className='mt-1 font-canopyMono text-[9.5px] uppercase tracking-[0.05em] text-canopy-offDim'>
            Block Time
          </div>
        </div>
      </div>
    </div>
  );
};
