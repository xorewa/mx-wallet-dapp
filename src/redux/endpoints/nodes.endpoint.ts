import { API_CACHE_DURATION_SECONDS, MAX_API_SIZE } from 'localConstants';
import { getBaseURL } from 'utils';
import { transformNetworkStakedTotal } from './helpers';

import { RootApi } from '../rootApi';

export interface NodeType {
  bls: string;
  name?: string;
  version?: string;
  shard: number;
  type: string;
  status: string;
  online: boolean;
  owner: string;
  stake: string;
  topUp: string;
  locked: string;
  rating: number;
}

const nodesEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getNodesByOwner: builder.query<NodeType[], string>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: (owner) => ({
        baseURL: getBaseURL(),
        url: '/nodes',
        method: 'GET',
        params: { owner, size: MAX_API_SIZE }
      })
    }),
    // Network-wide node counts by status -- used for the Validator Dashboard's
    // "Queue Size" (waiting) and "Active Validators" (eligible) network
    // stats. Verified against the real devnet API: status=waiting matched
    // the reference wallet's displayed "Queue Size" exactly at check time.
    getNodesCount: builder.query<number, { status?: string }>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: ({ status }) => ({
        baseURL: getBaseURL(),
        url: '/nodes/count',
        method: 'GET',
        params: status ? { status } : undefined
      })
    }),
    // Total network-wide staked value (base stake + top-up, across every
    // validator -- not just delegated ones) -- used as the denominator for
    // "Network Percentage" on the Validator Dashboard.
    getNetworkStakedTotal: builder.query<string, void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: '/network/economics',
        method: 'GET'
      }),
      transformResponse: transformNetworkStakedTotal
    })
  })
});

export const {
  useGetNodesByOwnerQuery,
  useGetNodesCountQuery,
  useGetNetworkStakedTotalQuery
} = nodesEndpoints;
