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

export interface ValidatorKeyPosition {
  blsKey: string;
  status: string;
  remainingUnBondPeriod?: number | string;
  queueIndex?: number;
  queueSize?: number;
}

export interface ValidatorStakeSnapshot {
  totalStaked: string;
  unstakedTokens?: Array<{ amount: string; expires?: number }>;
}

interface ValidatorAccountQuery {
  address: string;
  apiAddress: string;
}

const nodesEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getValidatorKeys: builder.query<
      ValidatorKeyPosition[],
      ValidatorAccountQuery
    >({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: ({ address, apiAddress }) => ({
        baseURL: apiAddress,
        url: `/accounts/${address}/keys`,
        method: 'GET',
        params: { size: MAX_API_SIZE }
      }),
      transformResponse: (response: ValidatorKeyPosition[]) => {
        if (
          !Array.isArray(response) ||
          response.some(
            (key) =>
              typeof key.blsKey !== 'string' || typeof key.status !== 'string'
          )
        )
          throw new Error('Invalid validator key response.');
        return response;
      }
    }),
    getValidatorStake: builder.query<
      ValidatorStakeSnapshot,
      ValidatorAccountQuery
    >({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: ({ address, apiAddress }) => ({
        baseURL: apiAddress,
        url: `/accounts/${address}/stake`,
        method: 'GET'
      }),
      transformResponse: (response: ValidatorStakeSnapshot) => {
        if (
          !response ||
          typeof response.totalStaked !== 'string' ||
          !/^\d+$/.test(response.totalStaked) ||
          (response.unstakedTokens !== undefined &&
            (!Array.isArray(response.unstakedTokens) ||
              response.unstakedTokens.some(
                (entry) =>
                  typeof entry.amount !== 'string' ||
                  !/^\d+$/.test(entry.amount) ||
                  (entry.expires !== undefined &&
                    (!Number.isSafeInteger(entry.expires) || entry.expires < 0))
              )))
        )
          throw new Error('Invalid validator stake response.');
        return response;
      }
    }),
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
  useGetValidatorKeysQuery,
  useGetValidatorStakeQuery,
  useGetNodesByOwnerQuery,
  useGetNodesCountQuery,
  useGetNetworkStakedTotalQuery
} = nodesEndpoints;
