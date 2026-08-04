import { faCircleInfo, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import { useNavigate } from 'react-router-dom';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { AuthRedirectWrapper } from 'wrappers';

// The minimum initial stake to deploy a delegation contract is a genesis
// economics constant, not exposed by the public API — this value is taken
// directly from the reference devnet wallet's own displayed threshold.
const MIN_DELEGATION_CONTRACT_STAKE_EGLD = 1250;

export const StakingProvider = () => {
  const navigate = useNavigate();
  const { account } = useGetAccountInfo();
  const {
    network: { egldLabel, decimals }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;

  const balance = new BigNumber(
    formatAmount({
      input: account.balance,
      decimals: numDecimals,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );
  const missing = BigNumber.max(
    0,
    new BigNumber(MIN_DELEGATION_CONTRACT_STAKE_EGLD).minus(balance)
  );
  const hasInsufficientFunds = missing.isGreaterThan(0);

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center gap-2 rounded-medium bg-warning-950 px-6 py-4 text-sm text-warning-200'>
          <FontAwesomeIcon icon={faShareNodes} className='h-4 w-4' />
          Your Staking Provider
        </div>

        {hasInsufficientFunds ? (
          <div className='rounded-medium bg-neutral-950 p-8'>
            <h1 className='text-3xl font-semibold'>
              <span className='text-warning-400'>Insufficient funds</span>{' '}
              <span className='text-neutral-100'>
                to deploy a delegation contract! Add more funds below.
              </span>
            </h1>

            <div className='mt-6 flex items-start gap-3 rounded-low bg-neutral-900 p-4 text-sm text-neutral-300'>
              <FontAwesomeIcon
                icon={faCircleInfo}
                className='mt-0.5 h-4 w-4 shrink-0 text-neutral-500'
              />
              <p>
                In order to deploy your own delegation smart contract, you need
                to put forward your initial stake of at least{' '}
                <strong>
                  {MIN_DELEGATION_CONTRACT_STAKE_EGLD} {egldLabel}
                </strong>{' '}
                which will be added to the staking pool.
                <br />
                <br />
                Your current balance is{' '}
                <strong>
                  {balance.toFixed(2)} {egldLabel}
                </strong>
                , meaning you need at least another{' '}
                <strong>
                  {missing.toFixed(2)} {egldLabel}
                </strong>{' '}
                to be able to deploy your first delegation contract.
              </p>
            </div>

            <button
              className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900'
              onClick={() => navigate(RouteNamesEnum.faucet)}
              type='button'
            >
              Receive funds
            </button>
          </div>
        ) : (
          <div className='rounded-medium bg-neutral-950 p-8'>
            <h1 className='text-3xl font-semibold text-neutral-100'>
              Deploy your own delegation contract
            </h1>
            <p className='mt-4 max-w-xl text-sm text-neutral-400'>
              You have enough {egldLabel} to deploy a delegation contract.
            </p>
            <button
              className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
              disabled
              title='Coming in a later phase'
              type='button'
            >
              Deploy Contract
            </button>
          </div>
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
