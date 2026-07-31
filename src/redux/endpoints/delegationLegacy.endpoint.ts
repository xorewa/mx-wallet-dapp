import { API_CACHE_DURATION_SECONDS } from 'localConstants';
import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface AccountDelegationLegacyType {
  userWithdrawOnlyStake: string;
  userWaitingStake: string;
  userActiveStake: string;
  userUnstakedStake: string;
  userDeferredPaymentStake: string;
  claimableRewards: string;
}

export interface NetworkDelegationLegacyType {
  totalWithdrawOnlyStake: string;
  totalWaitingStake: string;
  totalActiveStake: string;
  totalUnstakedStake: string;
  totalDeferredPaymentStake: string;
  numUsers: number;
}

const delegationLegacyEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAccountDelegationLegacy: builder.query<
      AccountDelegationLegacyType,
      string
    >({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: (address) => ({
        baseURL: getBaseURL(),
        url: `/accounts/${address}/delegation-legacy`,
        method: 'GET'
      })
    }),
    getNetworkDelegationLegacy: builder.query<
      NetworkDelegationLegacyType,
      void
    >({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: '/delegation-legacy',
        method: 'GET'
      })
    })
  })
});

export const {
  useGetAccountDelegationLegacyQuery,
  useGetNetworkDelegationLegacyQuery
} = delegationLegacyEndpoints;
