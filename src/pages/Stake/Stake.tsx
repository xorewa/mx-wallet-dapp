import { useEffect } from 'react';
import { OutputContainer } from 'components/OutputContainer';
import { useLazyGetStakingProvidersQuery } from 'redux/endpoints';

export const Stake = () => {
  const [fetchProviders, { data: providers, isLoading }] =
    useLazyGetStakingProvidersQuery();

  useEffect(() => {
    fetchProviders();
  }, []);

  return (
    <div
      className='flex flex-col gap-4 p-4'
      data-testid='stakePage'
    >
      <h2 className='text-xl font-medium text-gray-800'>Stake — Choose Provider</h2>

      <p className='text-sm text-gray-500'>
        Select a staking provider to delegate your xEGLD and earn rewards.
      </p>

      <OutputContainer isLoading={isLoading} className='p-0'>
        <div className='overflow-hidden rounded-lg bg-white shadow'>
          <table className='w-full divide-y divide-gray-200 table-auto'>
            <thead className='bg-gray-50'>
              <tr>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Provider</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>APR</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Fee</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Delegation Cap</th>
                <th className='px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500'>Users</th>
                <th className='px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500'>Action</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-200 bg-white'>
              {providers?.map((provider) => (
                <tr key={provider.provider} className='hover:bg-gray-50'>
                  <td className='px-4 py-3 text-sm font-medium text-gray-900'>
                    {provider.provider.slice(0, 12)}...{provider.provider.slice(-6)}
                  </td>
                  <td className='px-4 py-3 text-sm text-green-600'>
                    {(provider.apr * 100).toFixed(2)}%
                  </td>
                  <td className='px-4 py-3 text-sm text-gray-600'>
                    {provider.fee ? `${(provider.fee * 100).toFixed(1)}%` : '—'}
                  </td>
                  <td className='px-4 py-3 text-sm text-gray-600'>
                    {provider.delegationCap ? (
                      `${(parseInt(provider.delegationCap) / 1e18).toFixed(0)} xEGLD`
                    ) : '—'}
                  </td>
                  <td className='px-4 py-3 text-sm text-gray-600'>
                    {provider.numUsers ?? 0}
                  </td>
                  <td className='px-4 py-3 text-right'>
                    <a
                      href={`/staking-provider/${provider.provider}`}
                      className='inline-block rounded bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-200'
                    >
                      Delegate
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </OutputContainer>

      {!isLoading && providers?.length === 0 && (
        <p className='text-center text-sm text-gray-400'>No staking providers found</p>
      )}
    </div>
  );
};
