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
  maxDelegationCap?: string;
  maxRedelegateAmountAllowed?: string;
  checkCapOnRedelegate?: boolean;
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
    getOwnedProviders: builder.query<
      StakingProviderType[],
      { address: string; apiAddress: string }
    >({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: ({ address, apiAddress }) => ({
        baseURL: apiAddress,
        url: '/providers',
        method: 'GET',
        params: {
          owner: address,
          withIdentityInfo: true,
          withLatestInfo: true,
          size: MAX_API_SIZE
        }
      }),
      transformResponse: (response: StakingProviderType[]) => {
        if (
          !Array.isArray(response) ||
          response.some(
            (provider) =>
              typeof provider.provider !== 'string' ||
              typeof provider.owner !== 'string' ||
              typeof provider.locked !== 'string' ||
              !/^\d+$/.test(provider.locked) ||
              typeof provider.delegationCap !== 'string' ||
              !/^\d+$/.test(provider.delegationCap)
          )
        )
          throw new Error('Invalid owned provider response.');
        return response;
      }
    }),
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
    }),
    // Real on-chain flag for "does this address already own a delegation
    // contract" (ISSUE-280) -- the /providers list's own `owner` field is
    // NOT a reliable signal for this: confirmed live that a delegation
    // contract left with an incomplete makeNewContractFromValidatorData
    // deployment can show an `owner` that doesn't match the address that
    // actually triggered creation. This reads the exact same storage slot
    // mx-chain-go's callerAlreadyDeployed() checks
    // (vm/systemSmartContracts/delegationManager.go:631-633) directly, keyed
    // by the caller's own address under the delegation manager contract.
    getDelegationManagerCallerStorage: builder.query<
      string | undefined,
      { delegationManagerBech32Address: string; callerAddressHex: string }
    >({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: ({ delegationManagerBech32Address, callerAddressHex }) => ({
        baseURL: getBaseURL(),
        url: `/address/${delegationManagerBech32Address}/key/${callerAddressHex}`,
        method: 'GET'
      }),
      transformResponse: (response: { data: { value: string } }) =>
        response.data.value || undefined
    })
  })
});

export const {
  useGetOwnedProvidersQuery,
  useGetProvidersQuery,
  useGetIdentitiesQuery,
  useGetNetworkDelegationQuery,
  useGetDelegationManagerCallerStorageQuery
} = providersEndpoints;
