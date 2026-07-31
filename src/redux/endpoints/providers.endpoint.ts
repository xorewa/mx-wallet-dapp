import { API_CACHE_DURATION_SECONDS, MAX_API_SIZE } from 'localConstants';
import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface StakingProviderType {
  provider: string;
  owner: string;
  identity?: string;
  featured: boolean;
  numNodes: number;
  numUsers: number;
  stake: string;
  topUp: string;
  locked: string;
  apr: number;
  serviceFee: number;
  delegationCap: string;
}

export interface IdentityType {
  identity: string;
  name?: string;
  avatar?: string;
}

export interface NetworkDelegationType {
  stake: string;
  topUp: string;
  locked: string;
  minDelegation: string;
}

const providersEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getProviders: builder.query<StakingProviderType[], void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: '/providers',
        method: 'GET',
        params: { size: MAX_API_SIZE }
      })
    }),
    getIdentities: builder.query<IdentityType[], void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: '/identities',
        method: 'GET',
        params: { size: MAX_API_SIZE }
      })
    }),
    getNetworkDelegation: builder.query<NetworkDelegationType, void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: '/delegation',
        method: 'GET'
      })
    })
  })
});

export const {
  useGetProvidersQuery,
  useGetIdentitiesQuery,
  useGetNetworkDelegationQuery
} = providersEndpoints;
