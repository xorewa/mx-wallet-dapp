export interface NetworkEconomicsResponseType {
  data: {
    metrics: {
      erd_total_base_staked_value: string;
      erd_total_top_up_value: string;
    };
  };
}

// Total network-wide staked value = base stake + top-up, across every
// validator (not just delegated ones) -- used as the denominator for
// "Network Percentage" on the Validator Dashboard. BigInt arithmetic since
// these values regularly exceed Number.MAX_SAFE_INTEGER once denominated in
// the smallest unit (18 decimals).
export const transformNetworkStakedTotal = (
  response: NetworkEconomicsResponseType
): string =>
  (
    BigInt(response.data.metrics.erd_total_base_staked_value) +
    BigInt(response.data.metrics.erd_total_top_up_value)
  ).toString();
