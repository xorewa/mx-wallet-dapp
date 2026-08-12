import BigNumber from 'bignumber.js';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { useGetEconomicsQuery, useGetNodesByOwnerQuery } from 'redux/endpoints';
import { isExtremeApr } from 'utils/misc';

// Real staked amount for the connected account -- extracted from the same
// useGetNodesByOwnerQuery(address) + BigNumber(stake+topUp) reduce that was
// previously duplicated verbatim in ValidatorsCard and ValidatorDashboard.
// Used by the Canopy Dashboard's stat row (fixes a hardcoded-0 "Staked"
// value), the Staking panel's balance/stake branch, and ValidatorsCard.
export const useStakedAmount = () => {
  const {
    network: { decimals }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { address } = useGetAccountInfo();
  const { data: nodes, isLoading } = useGetNodesByOwnerQuery(address);
  const { data: economics } = useGetEconomicsQuery();

  const totalStake =
    nodes?.reduce(
      (sum, node) =>
        sum.plus(new BigNumber(node.stake)).plus(new BigNumber(node.topUp)),
      new BigNumber(0)
    ) ?? new BigNumber(0);

  const totalStakeEgld = totalStake.dividedBy(
    new BigNumber(10).pow(numDecimals)
  );
  const totalStakeFiat = economics?.price
    ? totalStakeEgld.multipliedBy(economics.price)
    : null;
  const aprPercent = economics?.baseApr ? economics.baseApr * 100 : undefined;
  const computedApy = aprPercent !== undefined ? aprPercent.toFixed(2) : null;

  return {
    isLoading,
    nodeCount: nodes?.length ?? 0,
    totalStake,
    totalStakeEgld,
    totalStakeFiat,
    apy: computedApy,
    isExtremeApy: isExtremeApr(aprPercent)
  };
};
