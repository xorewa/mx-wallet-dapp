import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useGetAccount, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import {
  useGetAccountDelegationLegacyQuery,
  useGetNetworkDelegationLegacyQuery
} from 'redux/endpoints';
import { AuthRedirectWrapper } from 'wrappers';
import { useEpochCountdown } from './hooks';

const formatEgld = (value: string | undefined, decimals: number) =>
  formatAmount({
    input: value ?? '0',
    decimals,
    digits: 4,
    addCommas: true,
    showLastNonZeroDecimal: false
  });

export const LegacyDelegation = () => {
  const { address } = useGetAccount();
  const {
    network: { egldLabel, decimals }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;

  const { data: myDelegation } = useGetAccountDelegationLegacyQuery(address);
  const { data: networkDelegation } = useGetNetworkDelegationLegacyQuery();
  const countdown = useEpochCountdown();

  const myTotalDelegation = myDelegation
    ? (
        BigInt(myDelegation.userActiveStake) +
        BigInt(myDelegation.userWaitingStake)
      ).toString()
    : undefined;

  const networkTotalDelegated = networkDelegation
    ? (
        BigInt(networkDelegation.totalActiveStake) +
        BigInt(networkDelegation.totalWaitingStake)
      ).toString()
    : undefined;

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <h1 className='text-3xl font-semibold text-neutral-100'>
          Legacy Delegation Dashboard
        </h1>

        <div className='rounded-medium bg-neutral-900 p-6'>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5'>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>My Total Delegation</p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(myTotalDelegation, numDecimals)} {egldLabel}
              </p>
            </div>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>My Active Delegation</p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(myDelegation?.userActiveStake, numDecimals)}{' '}
                {egldLabel}
              </p>
              <p className='mt-1 text-xs text-neutral-500'>Up to N/A APY</p>
              <button
                className='mt-3 rounded-low bg-brand px-3 py-1.5 text-xs font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                disabled
                title='Coming in a later phase'
                type='button'
              >
                Delegate Now
              </button>
            </div>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>
                My Waiting List Delegation
              </p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(myDelegation?.userWaitingStake, numDecimals)}{' '}
                {egldLabel}
              </p>
              <p className='mt-1 flex items-center gap-1 text-xs text-neutral-500'>
                0% APY
                <FontAwesomeIcon icon={faCircleInfo} className='h-3 w-3' />
              </p>
            </div>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>My Claimable Rewards</p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(myDelegation?.claimableRewards, numDecimals)}{' '}
                {egldLabel}
              </p>
            </div>
            <div className='rounded-low bg-neutral-950 p-4 text-center'>
              <p className='text-sm text-neutral-500'>Next Rewards Batch In</p>
              {countdown ? (
                <div className='mt-2 flex items-center justify-center gap-2'>
                  <div>
                    <p className='text-xl text-brand'>{countdown.hours}</p>
                    <p className='text-xs text-neutral-500'>hours</p>
                  </div>
                  <span className='text-xl text-neutral-600'>:</span>
                  <div>
                    <p className='text-xl text-brand'>{countdown.minutes}</p>
                    <p className='text-xs text-neutral-500'>minutes</p>
                  </div>
                  <span className='text-xl text-neutral-600'>:</span>
                  <div>
                    <p className='text-xl text-brand'>{countdown.seconds}</p>
                    <p className='text-xs text-neutral-500'>seconds</p>
                  </div>
                </div>
              ) : (
                <p className='mt-2 text-xl text-neutral-600'>--:--:--</p>
              )}
            </div>
          </div>
        </div>

        <div className='rounded-medium bg-neutral-900 p-6'>
          <h2 className='text-2xl font-medium text-neutral-500'>
            Network Overview
          </h2>
          <div className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3'>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>Total Delegated</p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(networkTotalDelegated, numDecimals)} {egldLabel}
              </p>
            </div>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>Active Delegation</p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(networkDelegation?.totalActiveStake, numDecimals)}{' '}
                {egldLabel}
              </p>
            </div>
            <div className='rounded-low bg-neutral-950 p-4'>
              <p className='text-sm text-neutral-500'>
                Waiting List Delegation
              </p>
              <p className='mt-2 text-xl text-neutral-100'>
                {formatEgld(networkDelegation?.totalWaitingStake, numDecimals)}{' '}
                {egldLabel}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AuthRedirectWrapper>
  );
};
