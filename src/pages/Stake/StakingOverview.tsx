import { useEffect } from 'react';
import { OutputContainer } from 'components/OutputContainer';
import { useGetAccountInfo } from 'lib';
import { useLazyGetUserDelegationsQuery } from 'redux/endpoints';

export const StakingOverview = () => {
  const { address, websocketEvent } = useGetAccountInfo();
  const [fetchDelegations, { data: delegations, isLoading }] =
    useLazyGetUserDelegationsQuery();

  useEffect(() => {
    if (address) fetchDelegations(address);
  }, [address, websocketEvent]);

  const totalStaked = delegations?.reduce(
    (sum, d) => sum + (parseInt(d.activeStake || '0') / 1e18), 0
  ) ?? 0;
  const totalRewards = delegations?.reduce(
    (sum, d) => sum + (parseInt(d.claimableRewards || '0') / 1e18), 0
  ) ?? 0;

  return (
    <div className='flex flex-col gap-4 p-4'>
      <h2 className='text-xl font-medium text-gray-800'>Staking</h2>

      {/* Summary cards */}
      <div className='grid gap-4 sm:grid-cols-3'>
        <div className='rounded-xl bg-white p-6 shadow'>
          <div className='text-sm text-gray-500'>Total Staked</div>
          <div className='mt-1 text-2xl font-bold text-gray-900'>
            {totalStaked.toFixed(4)} xEGLD
          </div>
        </div>
        <div className='rounded-xl bg-white p-6 shadow'>
          <div className='text-sm text-gray-500'>Claimable Rewards</div>
          <div className='mt-1 text-2xl font-bold text-green-600'>
            {totalRewards.toFixed(4)} xEGLD
          </div>
        </div>
        <div className='rounded-xl bg-white p-6 shadow'>
          <div className='text-sm text-gray-500'>Active Delegations</div>
          <div className='mt-1 text-2xl font-bold text-gray-900'>
            {delegations?.length ?? 0}
          </div>
        </div>
      </div>

      <OutputContainer isLoading={isLoading} className='p-0'>
        <div className='overflow-hidden rounded-lg bg-white shadow'>
          <table className='w-full divide-y divide-gray-200 table-auto'>
            <thead className='bg-gray-50'>
              <tr>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Contract</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Active Stake</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Rewards</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Status</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-200 bg-white'>
              {delegations?.map((d) => (
                <tr key={d.contract} className='hover:bg-gray-50'>
                  <td className='px-4 py-3 text-sm font-medium text-gray-900'>
                    {d.contract.slice(0, 12)}...{d.contract.slice(-6)}
                  </td>
                  <td className='px-4 py-3 text-sm text-gray-600'>
                    {(parseInt(d.activeStake || '0') / 1e18).toFixed(4)} xEGLD
                  </td>
                  <td className='px-4 py-3 text-sm text-green-600'>
                    {(parseInt(d.claimableRewards || '0') / 1e18).toFixed(4)} xEGLD
                  </td>
                  <td className='px-4 py-3 text-sm'>
                    <span className='rounded bg-green-100 px-2 py-0.5 text-xs text-green-700'>
                      {d.status || 'Active'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </OutputContainer>

      {!isLoading && delegations?.length === 0 && (
        <div className='flex flex-col items-center gap-3'>
          <p className='text-center text-sm text-gray-400'>No active delegations</p>
          <a
            href='/stake'
            className='rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700'
          >
            Start Staking
          </a>
        </div>
      )}
    </div>
  );
};
