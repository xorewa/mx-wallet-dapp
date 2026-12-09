import { API_CACHE_DURATION_SECONDS } from 'localConstants';
import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface AccountDelegationType {
  address: string;
  contract: string;
  userUnBondable: string;
  userActiveStake: string;
  claimableRewards: string;
  userUndelegatedList?: Array<{ amount: string; seconds: number }>;
}

const accountDelegationEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAccountDelegation: builder.query<AccountDelegationType[], string>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: (address) => ({
        baseURL: getBaseURL(),
        url: `/accounts/${address}/delegation`,
        method: 'GET'
      })
    })
  })
});

export const { useGetAccountDelegationQuery } = accountDelegationEndpoints;
