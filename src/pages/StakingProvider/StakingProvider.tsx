import { useEffect, useRef, useState } from 'react';
import {
  faCircleCheck,
  faCircleInfo,
  faTriangleExclamation
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { Button } from 'components/Button';
import {
  FeaturePageLayout,
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName,
  featurePageLayoutFieldLabelClassName as fieldLabelClassName,
  featurePageLayoutFieldWellClassName as fieldWellClassName
} from 'components/Layout/FeaturePageLayout';
import { MxLink } from 'components/MxLink';
import { useCloseToolModal, useSendTransactions } from 'hooks';
import {
  Address,
  DelegationTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import {
  addressIsValid,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { formatAmount, parseAmount } from 'lib/sdkDappUtils';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetOwnedProvidersQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { ProviderManagement } from './components/ProviderManagement';
import { getDeployedContractAddress } from './helpers/getDeployedContractAddress';

// The minimum initial stake to deploy a delegation contract is a genesis
// economics constant, not exposed by the public API -- this value is taken
// directly from the reference devnet wallet's own displayed threshold. A
// Dharitri genesis with a different threshold would silently block or
// under-block here; move this to network config before fork.
const MIN_DELEGATION_CONTRACT_STAKE_EGLD = 1250;

const truncateAddress = (address: string) =>
  `${address.slice(0, 10)}…${address.slice(-8)}`;

export const StakingProvider = () => {
  const closeToolModal = useCloseToolModal();
  const { address, account } = useGetAccountInfo();
  const {
    network: { chainId, egldLabel, decimals, apiAddress }
  } = useGetNetworkConfig();
  const { activeNetwork } = useSelector(networkSelector);
  const numDecimals = decimals ? Number(decimals) : 18;
  const ownedProviders = useGetOwnedProvidersQuery(
    { address, apiAddress },
    { skip: !address }
  );

  // Two independent useSendTransactions instances, deliberately not shared --
  // deploy and metadata are two independent transactions, potentially sent
  // minutes apart. A shared status would let their pending/success/fail
  // states collide (e.g. a stale metadata failure reading as a deploy
  // failure, or vice versa).
  const { sendTransactions, transactionStatus } = useSendTransactions();
  const {
    sendTransactions: sendMetadataTransactions,
    transactionStatus: metadataStatus
  } = useSendTransactions();

  const [deployedContractAddress, setDeployedContractAddress] = useState('');
  const [addressLookupError, setAddressLookupError] = useState('');
  const [isLookingUpAddress, setIsLookingUpAddress] = useState(false);
  const [manualAddress, setManualAddress] = useState('');
  // transactionStatus stays 'success' after a send completes -- without this
  // ref, the address-lookup effect below would refire on every unrelated
  // re-render while status remains 'success', not just the one transition
  // that actually followed a real deploy.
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
        // A deploy can succeed while this lookup fails -- the fallback lets
        // the user paste the address in directly rather than sending them to
        // hunt for it on the Transactions page.
        setAddressLookupError(
          'Your contract deployed successfully, but we could not automatically detect its address.'
        );
      })
      .finally(() => {
        setIsLookingUpAddress(false);
      });
  }, [transactionStatus, apiAddress, address]);

  const handleUseManualAddress = () => {
    if (!addressIsValid(manualAddress)) {
      return;
    }
    setDeployedContractAddress(manualAddress);
    setAddressLookupError('');
  };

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
    setManualAddress('');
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
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

  const deployed = transactionStatus === 'success';

  if (deployed) {
    const showAddressForm = Boolean(deployedContractAddress) && !metadataSaved;

    return (
      <FeaturePageLayout
        title='Name your provider'
        stepLabel='Step 2 of 2 · Identity'
        progress={1}
      >
        <div className='flex flex-col gap-4'>
          {deployedContractAddress && (
            <div className='flex items-center gap-[11px] rounded-[8px] border border-canopy-forestDim bg-canopy-forest/[0.12] px-3.5 py-3'>
              <FontAwesomeIcon
                icon={faCircleCheck}
                className='h-3.5 w-3.5 text-success-400'
              />
              <div>
                <div className='text-sm font-medium text-canopy-off'>
                  Contract live
                </div>
                <div className='font-canopyMono text-xs text-canopy-offDim'>
                  {truncateAddress(deployedContractAddress)}
                </div>
              </div>
            </div>
          )}

          {isLookingUpAddress && (
            <p className='text-sm text-canopy-offDim'>
              Looking up your new contract&apos;s address...
            </p>
          )}

          {addressLookupError && !deployedContractAddress && (
            <div className='flex flex-col gap-3 rounded-[8px] border border-danger-600/40 bg-danger-950 px-3.5 py-3 text-sm text-danger-300'>
              <span>{addressLookupError}</span>
              <div>
                <label
                  htmlFor='manualAddress'
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Delegation contract address
                </label>
                <input
                  className={fieldWellClassName}
                  data-testid={
                    DataTestIdsEnum.stakingProviderManualAddressInput
                  }
                  id='manualAddress'
                  onChange={(event) => setManualAddress(event.target.value)}
                  placeholder='Paste the address from your deploy transaction'
                  value={manualAddress}
                />
                <Button
                  className='mt-2.5 rounded-[8px] border border-canopy-lineStrong bg-transparent px-3.5 py-2 text-sm font-medium text-canopy-off disabled:cursor-not-allowed disabled:opacity-50'
                  disabled={!addressIsValid(manualAddress)}
                  onClick={handleUseManualAddress}
                  type='button'
                >
                  Use this address
                </Button>
              </div>
            </div>
          )}

          {!isLookingUpAddress &&
            !deployedContractAddress &&
            !addressLookupError && (
              <p className='text-sm text-canopy-offDim'>
                Until you set a name, delegators see only this address on the
                Stake page.
              </p>
            )}

          {showAddressForm && (
            <>
              <p className='text-[13.5px] leading-[1.6] text-canopy-offDim'>
                Until you set a name, delegators see only this address on the
                Stake page.
              </p>
              <div>
                <label
                  htmlFor='providerName'
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Name
                </label>
                <input
                  className={fieldWellClassName}
                  data-testid={DataTestIdsEnum.stakingProviderNameInput}
                  id='providerName'
                  onChange={(event) => setProviderName(event.target.value)}
                  placeholder='My Staking Provider'
                  value={providerName}
                />
              </div>
              <div>
                <label
                  htmlFor='providerWebsite'
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Website · optional
                </label>
                <input
                  className={fieldWellClassName}
                  data-testid={DataTestIdsEnum.stakingProviderWebsiteInput}
                  id='providerWebsite'
                  onChange={(event) => setProviderWebsite(event.target.value)}
                  placeholder='https://example.com'
                  value={providerWebsite}
                />
              </div>
              <div>
                <label
                  htmlFor='providerIdentifier'
                  className={classNames(fieldLabelClassName, 'mb-[7px]')}
                >
                  Keybase identifier · optional
                </label>
                <input
                  className={fieldWellClassName}
                  data-testid={DataTestIdsEnum.stakingProviderKeybaseInput}
                  id='providerIdentifier'
                  onChange={(event) =>
                    setProviderIdentifier(event.target.value)
                  }
                  placeholder='username, if verified on keybase.io'
                  value={providerIdentifier}
                />
                <p className='mt-1.5 text-[12.5px] text-canopy-offDim'>
                  Shows your verified avatar beside the provider name.
                </p>
              </div>

              {metadataError && (
                <div className='rounded-[8px] border border-danger-600/40 bg-danger-950 px-3.5 py-3 text-sm text-danger-300'>
                  {metadataError}
                </div>
              )}
            </>
          )}

          {metadataSaved && (
            <p className='text-sm text-success-400'>
              Metadata saved. It may take a few moments to appear on the Stake
              page.
            </p>
          )}
        </div>

        <div className={featurePageLayoutActionRowClassName}>
          <button
            type='button'
            className={featurePageLayoutCancelClassName}
            data-testid={DataTestIdsEnum.stakingProviderDoLaterBtn}
            onClick={closeToolModal}
          >
            {metadataSaved ? 'Done' : 'Do this later'}
          </button>
          {showAddressForm && (
            <Button
              className={featurePageLayoutCommitClassName}
              data-testid={DataTestIdsEnum.stakingProviderSaveNameBtn}
              disabled={metadataStatus === 'pending'}
              onClick={handleSetMetadata}
              type='button'
            >
              {metadataStatus === 'pending' ? 'Saving...' : 'Save name'}
            </Button>
          )}
        </div>
      </FeaturePageLayout>
    );
  }

  if (
    ownedProviders.isLoading ||
    (ownedProviders.isFetching && !ownedProviders.currentData)
  ) {
    return (
      <FeaturePageLayout title='Staking provider'>
        <p>Loading owned provider…</p>
      </FeaturePageLayout>
    );
  }
  if (ownedProviders.isError || !ownedProviders.currentData) {
    return (
      <FeaturePageLayout title='Staking provider'>
        <p role='alert'>Could not verify provider ownership.</p>
        <Button onClick={() => void ownedProviders.refetch()} type='button'>
          Retry
        </Button>
      </FeaturePageLayout>
    );
  }
  const owned = ownedProviders.currentData.filter(
    (item) => item.owner === address
  );
  if (owned.length > 0) {
    return (
      <FeaturePageLayout title='Manage staking provider'>
        {owned.map((provider) => (
          <ProviderManagement
            key={JSON.stringify([
              address,
              apiAddress,
              chainId,
              provider.provider
            ])}
            address={address}
            apiAddress={apiAddress}
            chainId={chainId}
            decimals={numDecimals}
            currency={egldLabel}
            provider={provider}
          />
        ))}
      </FeaturePageLayout>
    );
  }

  if (hasInsufficientFunds) {
    return (
      <FeaturePageLayout title='Become a staking provider'>
        <div className='flex flex-col gap-4'>
          <div className='flex items-start gap-3 rounded-[8px] border border-warning-400/30 bg-[#1A150A] px-4 py-3.5'>
            <FontAwesomeIcon
              icon={faTriangleExclamation}
              className='mt-0.5 h-3.5 w-3.5 text-warning-400'
            />
            <div>
              <div className='text-sm font-medium text-canopy-off'>
                You need {MIN_DELEGATION_CONTRACT_STAKE_EGLD} {egldLabel} to
                deploy
              </div>
              <div className='mt-0.5 text-[13px] leading-[1.55] text-canopy-offDim'>
                You hold {balance.toFixed(2)}, so you are {missing.toFixed(2)}{' '}
                short.
              </div>
            </div>
          </div>

          <p className='text-[13.5px] leading-[1.6] text-canopy-offDim'>
            The minimum is a genesis economics constant — the initial stake that
            seeds your pool, not a fee. It stays staked and earns alongside your
            delegators.
          </p>

          <div className='flex items-center justify-between rounded-[8px] border border-canopy-line bg-canopy-bg3 px-4 py-3.5'>
            <div>
              <div className={fieldLabelClassName}>Still needed</div>
              <div className='mt-1 text-lg font-medium text-warning-400'>
                {missing.toFixed(2)}{' '}
                <span className='text-canopy-offDim'>{egldLabel}</span>
              </div>
            </div>
            {activeNetwork.faucet ? (
              <MxLink
                className='shrink-0 rounded-[8px] bg-brand px-4 py-2 text-[13px] font-semibold text-neutral-900 hover:opacity-90'
                data-testid={DataTestIdsEnum.stakingProviderFaucetBtn}
                to={RouteNamesEnum.faucet}
              >
                Open faucet
              </MxLink>
            ) : (
              <span className='max-w-[160px] text-right text-xs text-canopy-offDim'>
                No faucet on this network
              </span>
            )}
          </div>
          <p className='text-[12.5px] leading-[1.5] text-canopy-offDim'>
            {activeNetwork.faucet
              ? 'Faucet gives test funds every 24 hours and only exists on test networks.'
              : 'This network has no faucet — acquire funds the way you normally would on it.'}
          </p>
        </div>

        <div className={featurePageLayoutActionRowClassName}>
          <button
            type='button'
            className={classNames(featurePageLayoutCancelClassName, 'flex-[2]')}
            onClick={closeToolModal}
          >
            Close
          </button>
        </div>
      </FeaturePageLayout>
    );
  }

  return (
    <FeaturePageLayout
      title='Become a staking provider'
      stepLabel='Step 1 of 2 · Contract'
      progress={0.5}
    >
      <div className='flex flex-col gap-4'>
        <p className='text-[13.5px] leading-[1.6] text-canopy-offDim'>
          You deploy a delegation contract others can stake into. You set the
          fee you take, and your own stake goes in first.
        </p>

        <div className='flex items-center justify-between rounded-[8px] border border-canopy-line bg-canopy-bg3 px-4 py-3.5'>
          <div>
            <div className={fieldLabelClassName}>Minimum to deploy</div>
            <div className='mt-1 text-lg font-medium text-canopy-off'>
              {MIN_DELEGATION_CONTRACT_STAKE_EGLD}{' '}
              <span className='text-canopy-offDim'>{egldLabel}</span>
            </div>
          </div>
          <div className='text-right'>
            <div className={fieldLabelClassName}>Your balance</div>
            <div className='mt-1 text-lg font-medium text-success-400'>
              {balance.toFixed(2)}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor='stakeAmount'
            className={classNames(fieldLabelClassName, 'mb-[7px]')}
          >
            Your initial stake
          </label>
          <input
            className={fieldWellClassName}
            data-testid={DataTestIdsEnum.stakingProviderStakeInput}
            id='stakeAmount'
            onChange={(event) => setStakeAmount(event.target.value)}
            value={stakeAmount}
          />
          <p className='mt-1.5 text-[12.5px] leading-[1.5] text-canopy-offDim'>
            Goes into the pool as the first delegation. Minimum{' '}
            {MIN_DELEGATION_CONTRACT_STAKE_EGLD} — a genesis constant, so it
            cannot be lowered.
          </p>
        </div>

        <div>
          <label
            htmlFor='maxCap'
            className={classNames(fieldLabelClassName, 'mb-[7px]')}
          >
            Delegation cap
          </label>
          <input
            className={fieldWellClassName}
            data-testid={DataTestIdsEnum.stakingProviderCapInput}
            id='maxCap'
            onChange={(event) => setMaxCap(event.target.value)}
            placeholder='Leave empty for uncapped'
            value={maxCap}
          />
          <p className='mt-1.5 text-[12.5px] leading-[1.5] text-canopy-offDim'>
            The most that can ever be staked here, yours included. Empty is sent
            on-chain as 0, which means uncapped.
          </p>
        </div>

        <div>
          <label
            htmlFor='serviceFee'
            className={classNames(fieldLabelClassName, 'mb-[7px]')}
          >
            Your service fee
          </label>
          <div className='relative'>
            <input
              className={classNames(fieldWellClassName, 'pr-8')}
              data-testid={DataTestIdsEnum.stakingProviderFeeInput}
              id='serviceFee'
              onChange={(event) => setServiceFee(event.target.value)}
              value={serviceFee}
            />
            <span className='absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-canopy-offDim'>
              %
            </span>
          </div>
          <p className='mt-1.5 text-[12.5px] leading-[1.5] text-canopy-offDim'>
            Your cut of what your delegators earn. Stored on-chain as 1000
            per-10000 — the wallet converts it, you never type basis points.
          </p>
        </div>

        <div className='flex gap-[11px] rounded-[8px] border border-canopy-gold/30 bg-[#191709] px-3.5 py-3 text-[13px] leading-[1.55] text-canopy-off'>
          <FontAwesomeIcon
            icon={faCircleInfo}
            className='mt-0.5 h-[11px] w-[11px] shrink-0 text-canopy-gold'
          />
          <span>
            Two transactions total: this deploy, then naming your provider. Both
            signed by you; the second can wait.
          </span>
        </div>

        {formError && (
          <div className='rounded-[8px] border border-danger-600/40 bg-danger-950 px-3.5 py-3 text-sm text-danger-300'>
            {formError}
          </div>
        )}
      </div>

      <div className={featurePageLayoutActionRowClassName}>
        <button
          type='button'
          className={featurePageLayoutCancelClassName}
          data-testid={DataTestIdsEnum.cancelBtn}
          onClick={closeToolModal}
        >
          Cancel
        </button>
        <Button
          className={featurePageLayoutCommitClassName}
          data-testid={DataTestIdsEnum.stakingProviderDeployBtn}
          disabled={transactionStatus === 'pending'}
          onClick={handleDeploy}
          type='button'
        >
          {transactionStatus === 'pending'
            ? 'Deploying...'
            : `Deploy for ${stakeAmount || 0} ${egldLabel}`}
        </Button>
      </div>
    </FeaturePageLayout>
  );
};
