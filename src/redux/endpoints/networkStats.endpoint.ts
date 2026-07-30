import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface NetworkStatsType {
  shards: number;
  blocks: number;
  accounts: number;
  transactions: number;
  scResults: number;
  refreshRate: number;
  epoch: number;
  roundsPassed: number;
  roundsPerEpoch: number;
}

const networkStatsEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getNetworkStats: builder.query<NetworkStatsType, void>({
      query: () => ({
        baseURL: getBaseURL(),
        url: '/stats',
        method: 'GET'
      })
    }),
    getTokensCount: builder.query<number, void>({
      query: () => ({
        baseURL: getBaseURL(),
        url: '/tokens/count',
        method: 'GET'
      })
    }),
    getApplicationsCount: builder.query<number, void>({
      query: () => ({
        baseURL: getBaseURL(),
        url: '/applications/count',
        method: 'GET'
      })
    })
  })
});

export const {
  useGetNetworkStatsQuery,
  useGetTokensCountQuery,
  useGetApplicationsCountQuery
} = networkStatsEndpoints;
