import {
  ACCOUNTS_ENDPOINT,
  TRANSACTIONS_ENDPOINT,
  ServerTransactionType
} from 'lib/sdkDapp';

import { API_CACHE_DURATION_SECONDS, MAX_API_SIZE } from 'localConstants';

import { RootApi } from 'redux/rootApi';
import { getBaseURL } from 'utils';

const transactionsEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getTransactions: builder.query<ServerTransactionType[], string>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: (address) => ({
        baseURL: getBaseURL(),
        url: `/${ACCOUNTS_ENDPOINT}/${address}/${TRANSACTIONS_ENDPOINT}`,
        method: 'GET',
        params: { size: MAX_API_SIZE }
      })
    }),
    getTransactionsCount: builder.query<number, string>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: (address) => ({
        baseURL: getBaseURL(),
        url: `/${ACCOUNTS_ENDPOINT}/${address}/${TRANSACTIONS_ENDPOINT}/count`,
        method: 'GET'
      })
    })
  })
});

export const {
  useLazyGetTransactionsQuery,
  useGetTransactionsQuery,
  useGetTransactionsCountQuery
} = transactionsEndpoints;
