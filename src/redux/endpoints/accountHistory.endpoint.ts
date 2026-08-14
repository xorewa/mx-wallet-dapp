import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface AccountBalanceHistoryEntryType {
  balance: string;
  timestamp: number;
  isSender?: boolean;
}

const accountHistoryEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAccountBalanceHistory: builder.query<
      AccountBalanceHistoryEntryType[],
      string
    >({
      query: (address) => ({
        baseURL: getBaseURL(),
        url: `/accounts/${address}/history`,
        method: 'GET',
        params: { size: 50 }
      })
    })
  })
});

export const { useGetAccountBalanceHistoryQuery } = accountHistoryEndpoints;
