import { ECONOMICS_ENDPOINT } from 'lib/sdkDapp';
import { API_CACHE_DURATION_SECONDS } from 'localConstants';
import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface EconomicsType {
  price?: number;
  totalSupply?: number;
  circulatingSupply?: number;
  staked?: number;
  marketCap?: number;
  apr?: number;
  topUpApr?: number;
  baseApr?: number;
  tokenMarketCap?: number;
}

const economicsEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getEconomics: builder.query<EconomicsType, void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: `/${ECONOMICS_ENDPOINT}`,
        method: 'GET'
      })
    })
  })
});

export const { useGetEconomicsQuery } = economicsEndpoints;
