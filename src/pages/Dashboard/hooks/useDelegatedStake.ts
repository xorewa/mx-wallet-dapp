import { useEffect, useState } from 'react';
import BigNumber from 'bignumber.js';
import { Address } from 'lib/sdkCore';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import {
  useGetAccountDelegationQuery,
  useGetEconomicsQuery,
  useGetProvidersQuery
} from 'redux/endpoints';
import { isExtremeApr } from 'utils/misc';
import { sumUserActiveStakeAcrossProviders } from './helpers/sumUserActiveStakeAcrossProviders';

// Real total of the connected account's delegation positions -- the "Staked"
// figure a regular delegator (the common case; not someone running their own
// validator node, which is the separate, node-ownership-based
// useStakedAmount/"Your Validator Stake" stat) actually expects to see.
//
// /accounts/{address}/delegation is mx-api-service's own endpoint for this,
// but its implementation (endpoints/delegation/delegation.service.ts)
// doesn't compute anything locally -- it proxies to a *separate* delegation-
// api service (config key `keys.delegation`), which for a private/self-
// hosted network can easily be pointed at nothing that knows about this
// chain (confirmed live on this project's own LDevnet: a real, successful
// 500 xEGLD delegation never appeared there, no matter how long we waited --
// not a caching/indexing delay). Rather than trusting that endpoint blindly,
// an empty result triggers a second-opinion fallback: sum each known
// provider's own getUserActiveStake(address) via direct VM query (a real,
// per-contract view function, verified against
// vm/systemSmartContracts/delegation.go) -- confirmed live against this
// exact scenario, it returned the correct 500 xEGLD.
export const useDelegatedStake = () => {
  const {
    network: { decimals, apiAddress }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { address } = useGetAccountInfo();

  const { data: accountDelegation, isLoading: isLoadingAccountDelegation } =
    useGetAccountDelegationQuery(address, { skip: !address });
  const { data: providers } = useGetProvidersQuery();
  const { data: economics } = useGetEconomicsQuery();

  const [fallbackStake, setFallbackStake] = useState<BigNumber | null>(null);
  const [isLoadingFallback, setIsLoadingFallback] = useState(false);

  const needsFallback =
    !isLoadingAccountDelegation &&
    (accountDelegation === undefined || accountDelegation.length === 0);

  useEffect(() => {
    if (!needsFallback || !address || !providers || providers.length === 0) {
      setFallbackStake(null);
      return undefined;
    }

    let cancelled = false;
    setIsLoadingFallback(true);

    sumUserActiveStakeAcrossProviders({
      apiAddress,
      addressHex: new Address(address).toHex(),
      providerAddresses: providers.map((provider) => provider.provider)
    })
      .then((total) => {
        if (!cancelled) {
          setFallbackStake(total);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingFallback(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [needsFallback, address, providers, apiAddress]);

  const primaryTotal =
    accountDelegation?.reduce(
      (sum, position) =>
        sum.plus(new BigNumber(position.userActiveStake || '0')),
      new BigNumber(0)
    ) ?? new BigNumber(0);

  const totalStake =
    needsFallback && fallbackStake ? fallbackStake : primaryTotal;

  const totalStakeEgld = totalStake.dividedBy(
    new BigNumber(10).pow(numDecimals)
  );
  const totalStakeFiat = economics?.price
    ? totalStakeEgld.multipliedBy(economics.price)
    : null;
  const aprPercent = economics?.baseApr ? economics.baseApr * 100 : undefined;
  const computedApy = aprPercent !== undefined ? aprPercent.toFixed(2) : null;

  return {
    isLoading:
      isLoadingAccountDelegation || (needsFallback && isLoadingFallback),
    totalStake,
    totalStakeEgld,
    totalStakeFiat,
    apy: computedApy,
    isExtremeApy: isExtremeApr(aprPercent)
  };
};
