import { API_CACHE_DURATION_SECONDS } from 'localConstants';

import { RootApi } from '../rootApi';

export interface StakingHistoryPointType {
  value: number;
  timestamp: number;
}

export interface StakingWidgetType {
  totalStaked: number;
  stakingPercentage: number;
  circulatingSupply: number;
  usersStaking: number;
  averageAPR: number;
  totalStaked7d: StakingHistoryPointType[];
  totalStaked30d: StakingHistoryPointType[];
  totalStakedAll: StakingHistoryPointType[];
}

// MultiversX-wide marketing/analytics figures, not per-network chain data --
// same fixed public endpoint the real reference wallet's own logged-out Home
// page uses for this widget (confirmed live via network-request inspection
// of wallet.multiversx.com), reachable with no auth. Deliberately NOT routed
// through getBaseURL() (the active network's own API): this stat is global
// to the MultiversX ecosystem regardless of which chain the wallet is
// currently pointed at, exactly like the reference's own behavior.
const STAKING_WIDGET_URL =
  'https://tools.multiversx.com/growth-api/explorer/widgets/staking';

const stakingWidgetEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getStakingWidget: builder.query<StakingWidgetType, void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        url: STAKING_WIDGET_URL,
        method: 'GET'
      })
    })
  })
});

export const { useGetStakingWidgetQuery } = stakingWidgetEndpoints;
