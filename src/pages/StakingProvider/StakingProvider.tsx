import { useEffect, useRef, useState } from 'react';
import { faCircleInfo, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import { useNavigate } from 'react-router-dom';
import { useSendTransactions } from 'hooks';
import {
  Address,
  DelegationTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount, parseAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { AuthRedirectWrapper } from 'wrappers';
import { getDeployedContractAddress } from './helpers/getDeployedContractAddress';

// The minimum initial stake to deploy a delegation contract is a genesis
// economics constant, not exposed by the public API — this value is taken
// directly from the reference devnet wallet's own displayed threshold.
const MIN_DELEGATION_CONTRACT_STAKE_EGLD = 1250;

export const StakingProvider = () => {
  const navigate = useNavigate();
  const { address, account } = useGetAccountInfo();
  const {
    network: { chainId, egldLabel, decimals, apiAddress }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { sendTransactions, transactionStatus } = useSendTransactions();

  // Separate hook instance (own transactionStatus) so the metadata step's
  // pending/success/fail state can never collide with the deploy step's --
  // they're two independent transactions, potentially sent minutes apart.
  const {
    sendTransactions: sendMetadataTransactions,
    transactionStatus: metadataStatus
  } = useSendTransactions();

  const [deployedContractAddress, setDeployedContractAddress] = useState('');
  const [addressLookupError, setAddressLookupError] = useState('');
  const [isLookingUpAddress, setIsLookingUpAddress] = useState(false);
  // useSendTransactions' transactionStatus stays 'success' after a send
  // completes -- without this, the address-lookup effect below would refire
  // on every unrelated re-render while status remains 'success', not just
  // the one transition that actually followed a real deploy.
  const resolvedDeploySuccessRef = useRef(false);

  const [providerName, setProviderName] = useState('');
  const [providerWebsite, setProviderWebsite] = useState('');
  const [providerIdentifier, setProviderIdentifier] = useState('');
  const [metadataError, setMetadataError] = useState('');
  const [metadataSaved, setMetadataSaved] = useState(false);

  useEffect(() => {
    if (transactionStatus !== 'success' || resolvedDeploySuccessRef.current) {
      return;
    }
    resolvedDeploySuccessRef.current = true;

    setIsLookingUpAddress(true);
    setAddressLookupError('');

    getDeployedContractAddress({ apiAddress, address })
      .then((contractAddress) => {
        setDeployedContractAddress(contractAddress);
      })
      .catch((error) => {
        console.error('Could not resolve the deployed contract address', error);
        setAddressLookupError(
          'Your contract deployed successfully, but we could not automatically detect its address. Check the Transactions page for the new contract to set its name, website, and identifier manually later.'
        );
      })
      .finally(() => {
        setIsLookingUpAddress(false);
      });
  }, [transactionStatus, apiAddress, address]);

  const handleSetMetadata = async () => {
    setMetadataError('');

    if (!providerName.trim()) {
      setMetadataError('Enter a name for your staking provider.');
      return;
    }

    try {
      const factory = new DelegationTransactionsFactory({
        config: new TransactionsFactoryConfig({ chainID: chainId })
      });
      const transaction = await factory.createTransactionForSettingMetadata(
        new Address(address),
        {
          delegationContract: new Address(deployedContractAddress),
          name: providerName.trim(),
          website: providerWebsite.trim(),
          identifier: providerIdentifier.trim()
        }
      );
      await sendMetadataTransactions([transaction]);
      setMetadataSaved(true);
    } catch (error) {
      setMetadataError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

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

  const [stakeAmount, setStakeAmount] = useState(
    String(MIN_DELEGATION_CONTRACT_STAKE_EGLD)
  );
  const [maxCap, setMaxCap] = useState('');
  const [serviceFee, setServiceFee] = useState('');
  const [formError, setFormError] = useState('');

  const handleDeploy = async () => {
    setFormError('');
    resolvedDeploySuccessRef.current = false;
    setDeployedContractAddress('');
    setAddressLookupError('');
    setMetadataSaved(false);

    const amountEgld = new BigNumber(stakeAmount || '0');
    if (amountEgld.isNaN() || amountEgld.isLessThan(0)) {
      setFormError('Enter a valid initial stake amount.');
      return;
    }
    if (amountEgld.isLessThan(MIN_DELEGATION_CONTRACT_STAKE_EGLD)) {
      setFormError(
        `Initial stake must be at least ${MIN_DELEGATION_CONTRACT_STAKE_EGLD} ${egldLabel}.`
      );
      return;
    }
    if (amountEgld.isGreaterThan(balance)) {
      setFormError('Initial stake exceeds your current balance.');
      return;
    }

    const maxCapEgld = new BigNumber(maxCap || '0');
    if (maxCapEgld.isNaN() || maxCapEgld.isLessThan(0)) {
      setFormError('Delegation cap must be 0 (uncapped) or a positive number.');
      return;
    }
    if (maxCapEgld.isGreaterThan(0) && maxCapEgld.isLessThan(amountEgld)) {
      setFormError(
        'Delegation cap must be at least your initial stake, or 0 for uncapped.'
      );
      return;
    }

    const serviceFeePercent = new BigNumber(serviceFee || '0');
    if (
      serviceFeePercent.isNaN() ||
      serviceFeePercent.isLessThan(0) ||
      serviceFeePercent.isGreaterThan(100)
    ) {
      setFormError('Service fee must be between 0 and 100%.');
      return;
    }

    try {
      const factory = new DelegationTransactionsFactory({
        config: new TransactionsFactoryConfig({ chainID: chainId })
      });
      const transaction =
        await factory.createTransactionForNewDelegationContract(
          new Address(address),
          {
            amount: BigInt(parseAmount(stakeAmount, numDecimals)),
            totalDelegationCap: BigInt(parseAmount(maxCap || '0', numDecimals)),
            // On-chain unit is per-10000 (e.g. 1000 = 10.00%), matching the
            // same conversion already used for validator-to-provider
            // conversion in ValidatorDashboard.tsx's handleConvertToStakingProvider.
            serviceFee: BigInt(Math.round(serviceFeePercent.toNumber() * 100))
          }
        );
      await sendTransactions([transaction]);
      setStakeAmount(String(MIN_DELEGATION_CONTRACT_STAKE_EGLD));
      setMaxCap('');
      setServiceFee('');
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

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
              You have enough {egldLabel} to deploy a delegation contract. Set
              your initial stake, an optional delegation cap, and your service
              fee below.
            </p>

            <div className='mt-6 flex max-w-sm flex-col gap-3'>
              <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                Initial stake ({egldLabel}, min{' '}
                {MIN_DELEGATION_CONTRACT_STAKE_EGLD})
                <input
                  value={stakeAmount}
                  onChange={(event) => setStakeAmount(event.target.value)}
                  className='rounded-low border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
                />
              </label>
              <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                Delegation cap ({egldLabel}, 0 = uncapped)
                <input
                  placeholder='0'
                  value={maxCap}
                  onChange={(event) => setMaxCap(event.target.value)}
                  className='rounded-low border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
                />
              </label>
              <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                Service fee (%)
                <input
                  placeholder='0'
                  value={serviceFee}
                  onChange={(event) => setServiceFee(event.target.value)}
                  className='rounded-low border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
                />
              </label>
            </div>

            {formError && (
              <div className='mt-4 max-w-sm rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
                {formError}
              </div>
            )}

            <button
              className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
              onClick={handleDeploy}
              disabled={transactionStatus === 'pending'}
              type='button'
            >
              {transactionStatus === 'pending'
                ? 'Deploying...'
                : 'Deploy Contract'}
            </button>
          </div>
        )}

        {transactionStatus === 'success' && (
          <div className='rounded-medium bg-neutral-950 p-8'>
            <h1 className='text-3xl font-semibold text-neutral-100'>
              Set your provider&apos;s name
            </h1>
            <p className='mt-4 max-w-xl text-sm text-neutral-400'>
              Your delegation contract is live. Give it a name, website, and
              identifier so delegators can recognize it on the Stake page
              instead of just its address.
            </p>

            {isLookingUpAddress && (
              <p className='mt-4 text-sm text-neutral-500'>
                Looking up your new contract&apos;s address...
              </p>
            )}

            {addressLookupError && (
              <div className='mt-4 max-w-xl rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
                {addressLookupError}
              </div>
            )}

            {deployedContractAddress && !metadataSaved && (
              <>
                <p className='mt-4 max-w-xl break-all font-mono text-xs text-neutral-500'>
                  {deployedContractAddress}
                </p>

                <div className='mt-6 flex max-w-sm flex-col gap-3'>
                  <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                    Name
                    <input
                      value={providerName}
                      onChange={(event) => setProviderName(event.target.value)}
                      placeholder='My Staking Provider'
                      className='rounded-low border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
                    />
                  </label>
                  <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                    Website (optional)
                    <input
                      value={providerWebsite}
                      onChange={(event) =>
                        setProviderWebsite(event.target.value)
                      }
                      placeholder='https://example.com'
                      className='rounded-low border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
                    />
                  </label>
                  <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                    Identifier (optional)
                    <input
                      value={providerIdentifier}
                      onChange={(event) =>
                        setProviderIdentifier(event.target.value)
                      }
                      placeholder='keybase.io username, if verified there'
                      className='rounded-low border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
                    />
                  </label>
                </div>

                {metadataError && (
                  <div className='mt-4 max-w-sm rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
                    {metadataError}
                  </div>
                )}

                <button
                  className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                  onClick={handleSetMetadata}
                  disabled={metadataStatus === 'pending'}
                  type='button'
                >
                  {metadataStatus === 'pending' ? 'Saving...' : 'Save'}
                </button>
              </>
            )}

            {metadataSaved && (
              <p className='mt-4 text-sm text-success-400'>
                Metadata saved. It may take a few moments to appear on the Stake
                page.
              </p>
            )}
          </div>
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
