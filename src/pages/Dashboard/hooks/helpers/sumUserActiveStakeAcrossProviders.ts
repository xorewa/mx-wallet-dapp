import axios from 'axios';
import BigNumber from 'bignumber.js';

// Only a safety valve for this fallback specifically (see useDelegatedStake) --
// querying every provider one-by-one doesn't scale to a real network with
// hundreds of providers, and isn't meant to: this path only ever runs when
// /accounts/{address}/delegation has already come back empty, as a second
// opinion for cases where that endpoint can't be trusted (e.g. proxies to a
// service with no knowledge of this chain). A real network with a working
// endpoint never reaches this function for its common (non-empty) case, and
// a genuinely-unstaked real account hitting this cap just falls back to
// trusting the (correct, empty) primary result instead of hanging on
// hundreds of parallel requests.
const MAX_PROVIDERS_FOR_FALLBACK = 60;

// getUserActiveStake is a real, per-contract VM-queryable view function
// (verified against mx-chain-go's vm/systemSmartContracts/delegation.go) --
// it returns 0 (not an error) for an address that never delegated to that
// specific contract, so it's safe to call across every known provider and
// sum whatever comes back.
export const sumUserActiveStakeAcrossProviders = async ({
  apiAddress,
  addressHex,
  providerAddresses
}: {
  apiAddress: string;
  addressHex: string;
  providerAddresses: string[];
}): Promise<BigNumber> => {
  if (
    providerAddresses.length === 0 ||
    providerAddresses.length > MAX_PROVIDERS_FOR_FALLBACK
  ) {
    return new BigNumber(0);
  }

  let unreachableCount = 0;

  const results = await Promise.all(
    providerAddresses.map(async (providerAddress) => {
      try {
        const { data } = await axios.post(`${apiAddress}/vm-values/query`, {
          scAddress: providerAddress,
          funcName: 'getUserActiveStake',
          args: [addressHex]
        });
        const base64Value = data?.data?.data?.returnData?.[0];
        if (!base64Value) {
          return new BigNumber(0);
        }
        const hex = Buffer.from(base64Value, 'base64').toString('hex');
        return hex ? new BigNumber(hex, 16) : new BigNumber(0);
      } catch {
        // Expected, not exceptional: the provider list on a shared/private
        // network can include addresses with no delegation contract code
        // actually deployed there (confirmed live -- one such address had
        // no `code`/`ownerAddress` fields at all in its own account data) --
        // logging each one individually is noise, not a real error to chase.
        unreachableCount += 1;
        return new BigNumber(0);
      }
    })
  );

  if (unreachableCount > 0) {
    console.warn(
      `sumUserActiveStakeAcrossProviders: ${unreachableCount}/${providerAddresses.length} providers could not be queried (likely no contract deployed there) -- treated as 0.`
    );
  }

  return results.reduce((sum, value) => sum.plus(value), new BigNumber(0));
};
