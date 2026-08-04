import BigNumber from 'bignumber.js';
import { MxLink } from 'components/MxLink';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery, useGetNodesByOwnerQuery } from 'redux/endpoints';

export const ValidatorsCard = () => {
  const {
    network: { egldLabel, decimals }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { address } = useGetAccountInfo();
  const { data: nodes } = useGetNodesByOwnerQuery(address);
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
  const computedApy = economics?.baseApr
    ? (economics.baseApr * 100).toFixed(2)
    : null;

  return (
    <div className='rounded-medium bg-neutral-825 p-6'>
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-medium text-neutral-100'>Validators</h2>
        <MxLink
          to={RouteNamesEnum.validate}
          className='rounded-low bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700'
        >
          Open Dashboard
        </MxLink>
      </div>

      <div className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <div className='rounded-low bg-neutral-900 p-4'>
          <p className='text-sm text-neutral-500'>Active Validators</p>
          <p className='text-lg text-neutral-100'>{nodes?.length ?? 0} Nodes</p>
          {computedApy && (
            <p className='text-xs text-neutral-500'>Up to {computedApy}% APY</p>
          )}
        </div>
        <div className='rounded-low bg-neutral-900 p-4'>
          <p className='text-sm text-neutral-500'>Your Validator Stake</p>
          <p className='text-lg text-neutral-100'>
            {formatAmount({
              input: totalStake.toFixed(0),
              decimals: numDecimals,
              digits: 4,
              addCommas: true,
              showLastNonZeroDecimal: false
            })}{' '}
            {egldLabel}
          </p>
          <p className='text-xs text-neutral-500'>
            ≈ ${totalStakeFiat ? totalStakeFiat.toFixed(2) : '0.00'}
          </p>
        </div>
      </div>
    </div>
  );
};
