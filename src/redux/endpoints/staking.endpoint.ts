import { getDelegationApi } from 'helpers';
import { RootApi } from 'redux/rootApi';

export interface StakingProviderType {
  provider: string;
  apr: number;
  fee: number;
  delegationCap: string;
  totalDelegated: string;
  serviceFee: number;
  numUsers: number;
}

export interface UserDelegationType {
  contract: string;
  activeStake: string;
  claimableRewards: string;
  undelegated: string;
  status: string;
}

const stakingEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getStakingProviders: builder.query<StakingProviderType[], void>({
      query: () => ({
        baseURL: getDelegationApi(),
        url: '/providers',
        method: 'GET'
      })
    }),
    getUserDelegations: builder.query<UserDelegationType[], string>({
      query: (address) => ({
        baseURL: getDelegationApi(),
        url: `/accounts/${address}/delegations`,
        method: 'GET'
      })
    })
  })
});

export const {
  useGetStakingProvidersQuery,
  useLazyGetStakingProvidersQuery,
  useGetUserDelegationsQuery,
  useLazyGetUserDelegationsQuery
} = stakingEndpoints;
