import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { OutputContainer } from 'components/OutputContainer';
import { useLazyGetStakingProvidersQuery, StakingProviderType } from 'redux/endpoints';

export const StakingProvider = () => {
  const { provider: providerAddress } = useParams();
  const [fetchProviders, { data: providers, isLoading }] =
    useLazyGetStakingProvidersQuery();
  const [delegateAmount, setDelegateAmount] = useState('');

  useEffect(() => {
    fetchProviders();
  }, []);

  const provider = providers?.find(
    (p: StakingProviderType) => p.provider === providerAddress
  );

  return (
    <div className='flex flex-col gap-4 p-4'>
      <h2 className='text-xl font-medium text-gray-800'>
        Staking Provider
      </h2>

      <OutputContainer isLoading={isLoading}>
        {provider && (
          <div className='flex flex-col gap-6'>
            {/* Provider info */}
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='rounded-xl bg-white p-6 shadow'>
                <h3 className='text-sm font-medium text-gray-500'>Provider Address</h3>
                <p className='mt-1 break-all text-sm text-gray-900'>
                  {provider.provider}
                </p>
              </div>
              <div className='rounded-xl bg-white p-6 shadow'>
                <h3 className='text-sm font-medium text-gray-500'>APR</h3>
                <p className='mt-1 text-2xl font-bold text-green-600'>
                  {(provider.apr * 100).toFixed(2)}%
                </p>
              </div>
              <div className='rounded-xl bg-white p-6 shadow'>
                <h3 className='text-sm font-medium text-gray-500'>Service Fee</h3>
                <p className='mt-1 text-lg font-medium text-gray-900'>
                  {provider.fee ? `${(provider.fee * 100).toFixed(1)}%` : '—'}
                </p>
              </div>
              <div className='rounded-xl bg-white p-6 shadow'>
                <h3 className='text-sm font-medium text-gray-500'>Delegation Cap</h3>
                <p className='mt-1 text-lg font-medium text-gray-900'>
                  {provider.delegationCap
                    ? `${(parseInt(provider.delegationCap) / 1e18).toFixed(0)} xEGLD`
                    : '—'}
                </p>
              </div>
            </div>

            {/* Delegate form */}
            <div className='rounded-xl bg-white p-6 shadow'>
              <h3 className='mb-4 text-lg font-medium text-gray-800'>Delegate</h3>
              <div className='flex flex-col gap-3'>
                <label className='text-sm text-gray-600'>Amount (xEGLD)</label>
                <input
                  type='number'
                  value={delegateAmount}
                  onChange={(e) => setDelegateAmount(e.target.value)}
                  placeholder='0.0'
                  className='rounded-lg border border-gray-300 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none'
                  step='0.0001'
                  min='0'
                />
                <button
                  disabled={!delegateAmount || parseFloat(delegateAmount) <= 0}
                  className='rounded-lg bg-blue-600 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
                >
                  Delegate {delegateAmount || '0'} xEGLD
                </button>
                <p className='text-xs text-gray-400'>
                  This will send a delegate transaction to the staking contract.
                  Transaction signing requires wallet connection.
                </p>
              </div>
            </div>
          </div>
        )}
      </OutputContainer>
    </div>
  );
};
