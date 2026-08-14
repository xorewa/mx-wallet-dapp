import { API_CACHE_DURATION_SECONDS } from 'localConstants';
import { getBaseURL } from 'utils';

import { RootApi } from '../rootApi';

export interface NetworkConfigResponseType {
  data: {
    config: {
      erd_round_duration: number;
    };
  };
}

// Real round duration (ms), used for the Unlock screen's "Block Time" stat --
// verified against the active network's actual /network/config response
// (e.g. 6000ms on devnet), not a placeholder value.
const transformRoundDuration = (response: NetworkConfigResponseType): number =>
  response.data.config.erd_round_duration;

const networkConfigEndpoints = RootApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getRoundDuration: builder.query<number, void>({
      keepUnusedDataFor: API_CACHE_DURATION_SECONDS,
      query: () => ({
        baseURL: getBaseURL(),
        url: '/network/config',
        method: 'GET'
      }),
      transformResponse: transformRoundDuration
    })
  })
});

export const { useGetRoundDurationQuery } = networkConfigEndpoints;
