import { useEffect, useState } from 'react';
import {
  faArrowLeft,
  faGift,
  faTriangleExclamation
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import { Link, useNavigate } from 'react-router-dom';
import { useEpochCountdown, useSendTransactions } from 'hooks';
import {
  Address,
  TransactionsFactoryConfig,
  ValidatorPublicKey
} from 'lib/sdkCore';
import { ValidatorsTransactionsFactory } from 'lib/sdkCoreValidators';
import {
  addressIsValid,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { formatAmount, parseAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import {
  useGetDelegationManagerCallerStorageQuery,
  useGetEconomicsQuery,
  useGetNetworkStakedTotalQuery,
  useGetNodesByOwnerQuery,
  useGetNodesCountQuery
} from 'redux/endpoints';
import { isExtremeApr } from 'utils';
import { AuthRedirectWrapper } from 'wrappers';
import { ActionCard } from './components/ActionCard';
import { AddNodesModal } from './components/AddNodesModal';

// Real, protocol-level constant (stakePerNode), not a guess -- confirmed
// against mx-api-service's own network.service.ts, the same source this
// wallet's APR figures are derived from.
const MIN_STAKE_PER_NODE_EGLD = 2500;

// Fixed system contract address (@multiversx/sdk-core's own
// DELEGATION_MANAGER_SC_ADDRESS_HEX constant) -- identical on every
// MultiversX-family network, not network-specific.
const DELEGATION_MANAGER_SC_ADDRESS_HEX =
  '000000000000000000010000000000000000000000000000000000000004ffff';
// "erd" is the bech32 human-readable part used network-wide (mainnet,
// devnet, testnet, every sovereign/LDevnet build) -- not a per-network
// value, so this isn't read from network config.
const DELEGATION_MANAGER_SC_BECH32_ADDRESS = Address.newFromHex(
  DELEGATION_MANAGER_SC_ADDRESS_HEX,
  'erd'
).toBech32();

type OpenPanel =
  | null
  | 'addNodes'
  | 'topUp'
  | 'removeStake'
  | 'changeRewards'
  | 'convert';

const truncateBls = (bls: string) => `${bls.slice(0, 10)}...${bls.slice(-6)}`;

export const ValidatorDashboard = () => {
  const navigate = useNavigate();
  const { address, account } = useGetAccountInfo();
  const {
    network: { chainId, egldLabel, decimals, name: networkName }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { sendTransactions, transactionStatus } = useSendTransactions();
  const countdown = useEpochCountdown();

  const {
    data: nodes,
    isLoading: isLoadingNodes,
    refetch: refetchNodes
  } = useGetNodesByOwnerQuery(address);
  const { data: economics } = useGetEconomicsQuery();
  const { data: queueSize, refetch: refetchQueueSize } = useGetNodesCountQuery({
    status: 'waiting'
  });
  const { data: eligibleCount, refetch: refetchEligibleCount } =
    useGetNodesCountQuery({ status: 'eligible' });
  const { data: networkStakedTotal, refetch: refetchNetworkStakedTotal } =
    useGetNetworkStakedTotalQuery();

  // ISSUE-280: makeNewContractFromValidatorData ("Convert to staking
  // provider") is a one-shot action on the real chain -- an address that
  // already owns a delegation contract (by this path or the separate
  // createNewDelegationContract flow, e.g. via Staking Provider) can never
  // succeed here again. This reads the exact same storage slot
  // mx-chain-go's callerAlreadyDeployed() checks
  // (vm/systemSmartContracts/delegationManager.go:631-633), keyed by this
  // account's own address under the delegation manager contract --
  // confirmed live to be the reliable signal. /providers' own `owner`
  // field is NOT reliable here: a delegation contract left behind by an
  // incomplete deployment can show an owner that doesn't match the
  // address that actually triggered creation.
  const { data: delegationManagerCallerStorage } =
    useGetDelegationManagerCallerStorageQuery(
      {
        delegationManagerBech32Address: DELEGATION_MANAGER_SC_BECH32_ADDRESS,
        callerAddressHex: address ? new Address(address).toHex() : ''
      },
      { skip: !address }
    );
  const alreadyHasDelegationContract = Boolean(delegationManagerCallerStorage);

  // None of these queries poll or auto-invalidate -- a successful top
  // up/remove/change/convert changes exactly the data they show, but
  // without this they'd sit on their pre-transaction cached values
  // indefinitely (confirmed live: after a real successful unStake, the
  // Keys table kept showing the node as still staked until a manual page
  // reload). Real on-chain state itself may still lag an epoch behind for
  // node-status changes specifically (eligible/waiting lists are only
  // recomputed at epoch boundaries) -- this just makes sure the page picks
  // up new data as soon as it's actually there instead of never asking.
  useEffect(() => {
    if (transactionStatus === 'success') {
      refetchNodes();
      refetchQueueSize();
      refetchEligibleCount();
      refetchNetworkStakedTotal();
    }
  }, [transactionStatus]);

  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const togglePanel = (panel: OpenPanel) =>
    setOpenPanel((current) => (current === panel ? null : panel));

  const [formError, setFormError] = useState('');
  const [topUpAmount, setTopUpAmount] = useState('');
  const [selectedBlsKeys, setSelectedBlsKeys] = useState<string[]>([]);
  const [changeRewardsAddress, setChangeRewardsAddress] = useState('');
  const [maxCap, setMaxCap] = useState('');
  const [serviceFee, setServiceFee] = useState('');

  const totalStake =
    nodes?.reduce(
      (sum, node) =>
        sum.plus(new BigNumber(node.stake)).plus(new BigNumber(node.topUp)),
      new BigNumber(0)
    ) ?? new BigNumber(0);

  const nodeCount = nodes?.length ?? 0;
  const computedApyNumber = economics?.baseApr ? economics.baseApr * 100 : null;
  const computedApy = computedApyNumber?.toFixed(2) ?? null;
  const isComputedApyExtreme = isExtremeApr(computedApyNumber ?? undefined);
  const networkPercentage =
    networkStakedTotal && totalStake.isGreaterThan(0)
      ? totalStake
          .dividedBy(new BigNumber(networkStakedTotal))
          .multipliedBy(100)
          .toFixed(2)
      : '0.00';

  const onlineNodeCount = nodes?.filter((node) => node.online).length ?? 0;
  const offlineNodeCount = nodeCount - onlineNodeCount;
  // "all waiting" / "all active" -- only shown when every node genuinely
  // shares one status; a real mixed fleet just gets the online/offline
  // subline below instead of a fabricated aggregate label.
  const commonNodeStatus =
    nodeCount > 0 && nodes?.every((node) => node.status === nodes[0].status)
      ? nodes[0].status
      : null;

  const formatEgldNumber = (value: BigNumber.Value) =>
    formatAmount({
      input: new BigNumber(value).toFixed(0),
      decimals: numDecimals,
      digits: 4,
      addCommas: true,
      showLastNonZeroDecimal: false
    });
  const formatEgld = (value: BigNumber.Value) =>
    `${formatEgldNumber(value)} ${egldLabel}`;

  const resetForms = () => {
    setFormError('');
    setTopUpAmount('');
    setSelectedBlsKeys([]);
    setChangeRewardsAddress('');
    setMaxCap('');
    setServiceFee('');
    setOpenPanel(null);
  };

  const handleTopUp = async () => {
    try {
      const amount = BigInt(parseAmount(topUpAmount || '0', numDecimals));
      // Same "insufficient gas limit" pattern as handleRemoveStake below --
      // confirmed live, a real stake (top up) tx with the default-derived
      // 5,057,500 gas limit failed on-chain with "insufficient gas limit"
      // (hash 7f0b793d...81d03e).
      const config = new TransactionsFactoryConfig({ chainID: chainId });
      config.gasLimitForToppingUp = config.gasLimitForToppingUp * 2n;
      const topUpFactory = new ValidatorsTransactionsFactory({ config });
      const transaction = await topUpFactory.createTransactionForToppingUp(
        new Address(address),
        { amount }
      );
      await sendTransactions([transaction]);
      resetForms();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

  // Node-based unStake only (deactivates the selected BLS keys and their
  // full backing stake) -- NOT the only real unstaking path. mx-chain-go's
  // validator.go also exposes unStakeTokens(amount) (SDK:
  // createTransactionForUnstakingTokens), a genuinely separate mechanism
  // that withdraws excess stake sitting above what backs your currently-
  // active nodes, without touching any node (verified against
  // validator.go:1609-1651; it explicitly refuses to drop an active node
  // below the 2500 minimum, so it's additive to this flow, not a
  // replacement for it). Not built here -- flagged, not silently omitted.
  const handleRemoveStake = async () => {
    try {
      const publicKeys = selectedBlsKeys.map(
        (hex) => new ValidatorPublicKey(Buffer.from(hex, 'hex'))
      );
      // Same class of bug as Guardian.tsx's handleRemove: the SDK's default
      // gasLimitForUnstaking (5,000,000/key) isn't enough on this network --
      // confirmed live, a real unStake tx with the default-derived 10,639,500
      // total gas limit (1 key) failed on-chain with "insufficient gas
      // limit" (hash f7fb4d9a...c1cafe). Doubling for real headroom, same
      // fix shape as the guardian removal case.
      const config = new TransactionsFactoryConfig({ chainID: chainId });
      config.gasLimitForUnstaking = config.gasLimitForUnstaking * 2n;
      const unstakeFactory = new ValidatorsTransactionsFactory({ config });
      const transaction = await unstakeFactory.createTransactionForUnstaking(
        new Address(address),
        { publicKeys }
      );
      await sendTransactions([transaction]);
      resetForms();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

  const handleChangeRewardsAddress = async () => {
    if (!addressIsValid(changeRewardsAddress)) {
      setFormError('Rewards address is invalid');
      return;
    }
    try {
      // Not yet independently confirmed to fail like handleTopUp/
      // handleRemoveStake above, but every system-smart-contract call
      // checked so far on this network has needed doubled gas (3 for 3) --
      // applying the same headroom preemptively rather than waiting for a
      // 4th real failed transaction to prove the same point.
      const config = new TransactionsFactoryConfig({ chainID: chainId });
      config.gasLimitForChangingRewardsAddress =
        config.gasLimitForChangingRewardsAddress * 2n;
      const changeRewardsFactory = new ValidatorsTransactionsFactory({
        config
      });
      const transaction =
        await changeRewardsFactory.createTransactionForChangingRewardsAddress(
          new Address(address),
          { rewardsAddress: new Address(changeRewardsAddress) }
        );
      await sendTransactions([transaction]);
      resetForms();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

  const handleConvertToStakingProvider = async () => {
    // ISSUE-280: this is structurally guaranteed to fail (and burns real
    // gas) once the account already owns a delegation contract -- the UI
    // already disables both buttons for this, this is the same guard
    // applied at the handler itself so no path (race condition on
    // `providers` loading, future callers) can reach the real transaction.
    if (alreadyHasDelegationContract) {
      setFormError(
        'This account already owns a delegation contract. Manage it from Staking Provider instead.'
      );
      return;
    }
    try {
      // The preemptive 2x headroom that worked for the other three calls on
      // this network wasn't enough here -- confirmed live, a real
      // makeNewContractFromValidatorData tx with the doubled (102,104,000)
      // gas limit still failed on-chain with "not enough gas" (hash
      // 8648ad52...0f41b317). Deploying an actual delegation contract is a
      // heavier one-time operation than the other three calls, so going to
      // 4x rather than nudging up incrementally and risking a third real
      // failed transaction to find the next threshold.
      const config = new TransactionsFactoryConfig({ chainID: chainId });
      config.gasLimitForCreatingDelegationContractFromValidator =
        config.gasLimitForCreatingDelegationContractFromValidator * 4n;
      const convertFactory = new ValidatorsTransactionsFactory({ config });
      const transaction =
        await convertFactory.createTransactionForNewDelegationContractFromValidatorData(
          new Address(address),
          {
            maxCap: BigInt(parseAmount(maxCap || '0', numDecimals)),
            fee: BigInt(Math.round(Number(serviceFee || '0') * 100))
          }
        );
      await sendTransactions([transaction]);
      resetForms();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

  const toggleBlsKey = (bls: string) =>
    setSelectedBlsKeys((current) =>
      current.includes(bls)
        ? current.filter((key) => key !== bls)
        : [...current, bls]
    );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col font-canopySans text-canopy-off'>
        <button
          type='button'
          onClick={() => navigate(RouteNamesEnum.dashboard)}
          className='mb-2 flex w-fit items-center gap-2 text-[13px] text-canopy-offDim hover:text-canopy-off'
        >
          <FontAwesomeIcon icon={faArrowLeft} className='h-[11px] w-[11px]' />
          Dashboard
        </button>

        <div className='mb-[22px] flex items-end justify-between gap-4'>
          <div>
            <h1 className='text-[28px] font-semibold text-canopy-off'>
              Your validator nodes
            </h1>
            <p className='mt-1.5 max-w-[70ch] text-sm leading-[1.6] text-canopy-offDim'>
              Track key status and manage stake for nodes you run. To manage a
              delegation contract instead, use{' '}
              <Link
                to={RouteNamesEnum.stakingProvider}
                className='text-brand hover:underline'
              >
                Staking Provider
              </Link>
              .
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-3 rounded-[14px] border border-canopy-line bg-canopy-bg2 px-4 py-3'>
            <FontAwesomeIcon
              icon={faGift}
              className='h-[15px] w-[15px] text-canopy-gold'
            />
            <div>
              <div className='font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
                Next rewards
              </div>
              <div className='font-medium tabular-nums text-canopy-off'>
                {countdown
                  ? `${countdown.hours}:${countdown.minutes}:${countdown.seconds}`
                  : '--:--:--'}
              </div>
            </div>
          </div>
        </div>

        <div className='grid grid-cols-3 overflow-hidden rounded-[14px] border border-canopy-line bg-canopy-bg2'>
          <div className='px-5 py-4'>
            <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Your stake
            </div>
            <div className='text-lg font-medium text-canopy-off'>
              {formatEgldNumber(totalStake)}{' '}
              <span className='text-canopy-offDim'>{egldLabel}</span>
            </div>
            <div className='mt-0.5 text-xs text-canopy-offDim'>
              {nodeCount} node{nodeCount === 1 ? '' : 's'} ×{' '}
              {MIN_STAKE_PER_NODE_EGLD.toLocaleString('en-US')} minimum
            </div>
          </div>
          <div className='border-l border-canopy-line px-5 py-4'>
            <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Network share
            </div>
            <div className='text-lg font-medium text-canopy-off'>
              {networkPercentage}%
            </div>
            <div className='mt-0.5 text-xs text-canopy-offDim'>
              of all staked {egldLabel}
            </div>
          </div>
          <div className='border-l border-canopy-line px-5 py-4'>
            <div className='mb-1.5 flex items-center gap-1.5 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Computed APY
              {isComputedApyExtreme && (
                <FontAwesomeIcon
                  icon={faTriangleExclamation}
                  className='h-[11px] w-[11px] text-[#e8a835]'
                />
              )}
            </div>
            <div
              className={classNames('text-lg font-medium', {
                'text-[#e8a835]': isComputedApyExtreme,
                'text-canopy-off': !isComputedApyExtreme
              })}
            >
              {computedApy
                ? `${Number(computedApy).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}%`
                : '—'}
            </div>
            {isComputedApyExtreme && (
              <div className='mt-0.5 text-xs text-canopy-offDim'>
                Distorted by low participation on {networkName}
              </div>
            )}
          </div>
          <div className='border-t border-canopy-line px-5 py-4'>
            <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Active set
            </div>
            <div className='text-lg font-medium text-canopy-off'>
              {eligibleCount ?? '—'}
              {eligibleCount !== undefined && queueSize !== undefined && (
                <span className='text-canopy-offDim'>
                  {' '}
                  / {eligibleCount + queueSize}
                </span>
              )}
            </div>
            <div className='mt-0.5 text-xs text-canopy-offDim'>
              eligible validators network-wide
            </div>
          </div>
          <div className='border-l border-t border-canopy-line px-5 py-4'>
            <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Queue
            </div>
            <div className='text-lg font-medium text-canopy-off'>
              {queueSize ?? '—'}
            </div>
            <div className='mt-0.5 text-xs text-canopy-offDim'>
              nodes waiting to enter
            </div>
          </div>
          <div className='border-l border-t border-canopy-line px-5 py-4'>
            <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
              Your nodes
            </div>
            <div className='flex items-baseline gap-2'>
              <span className='text-lg font-medium text-canopy-off'>
                {nodeCount}
              </span>
              {commonNodeStatus && (
                <span className='rounded-full bg-[#e8a835]/[0.16] px-2 py-px font-canopyMono text-[11px] text-[#e8a835]'>
                  all {commonNodeStatus.toLowerCase()}
                </span>
              )}
            </div>
            <div className='mt-0.5 text-xs text-canopy-offDim'>
              {onlineNodeCount} online · {offlineNodeCount} offline
            </div>
          </div>
        </div>

        {formError && (
          <div className='mt-5 rounded-[8px] border border-danger-600 bg-danger-950 px-4 py-3 text-sm text-danger-300'>
            {formError}
          </div>
        )}

        <div className='mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <ActionCard
            title='Top up'
            description='Add stake to earn more from the same nodes.'
            isOpen={openPanel === 'topUp'}
            onToggle={() => togglePanel('topUp')}
            actionLabel='Top up'
            disabled={nodeCount === 0}
            disabledReason='Add a validator node first'
            variant='primary'
          >
            <input
              placeholder={`Amount (${egldLabel})`}
              value={topUpAmount}
              onChange={(event) => setTopUpAmount(event.target.value)}
              className='rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] text-sm text-canopy-off placeholder-canopy-offDim/60'
            />
            <button
              type='button'
              onClick={handleTopUp}
              disabled={!topUpAmount || transactionStatus === 'pending'}
              className='rounded-[8px] bg-brand px-4 py-[11px] text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {transactionStatus === 'pending' ? 'Sending…' : 'Confirm top up'}
            </button>
          </ActionCard>

          <ActionCard
            title='Change rewards address'
            description='Send node rewards somewhere other than this account.'
            isOpen={openPanel === 'changeRewards'}
            onToggle={() => togglePanel('changeRewards')}
            actionLabel='Change'
            disabled={nodeCount === 0}
            disabledReason='Add a validator node first'
            variant='neutral'
          >
            <input
              placeholder='New rewards address'
              value={changeRewardsAddress}
              onChange={(event) => setChangeRewardsAddress(event.target.value)}
              className='rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] text-sm text-canopy-off placeholder-canopy-offDim/60'
            />
            <button
              type='button'
              onClick={handleChangeRewardsAddress}
              disabled={
                !changeRewardsAddress || transactionStatus === 'pending'
              }
              className='rounded-[8px] bg-brand px-4 py-[11px] text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {transactionStatus === 'pending' ? 'Sending…' : 'Confirm change'}
            </button>
          </ActionCard>

          <ActionCard
            title='Convert to staking provider'
            description={
              alreadyHasDelegationContract ? (
                <>
                  This account already owns a delegation contract -- an address
                  can only own one. Manage it from{' '}
                  <Link
                    to={RouteNamesEnum.stakingProvider}
                    className='text-brand hover:underline'
                  >
                    Staking Provider
                  </Link>{' '}
                  instead.
                </>
              ) : (
                'Deploy a delegation contract so others can stake with you.'
              )
            }
            isOpen={openPanel === 'convert'}
            onToggle={() => togglePanel('convert')}
            actionLabel='Convert'
            disabled={nodeCount === 0 || alreadyHasDelegationContract}
            disabledReason={
              alreadyHasDelegationContract
                ? 'This account already owns a delegation contract'
                : 'Add a validator node first'
            }
            variant='neutral'
          >
            <input
              placeholder={`Max delegation cap (${egldLabel}, 0 = uncapped)`}
              value={maxCap}
              onChange={(event) => setMaxCap(event.target.value)}
              className='rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] text-sm text-canopy-off placeholder-canopy-offDim/60'
            />
            <input
              placeholder='Service fee (%)'
              value={serviceFee}
              onChange={(event) => setServiceFee(event.target.value)}
              className='rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] text-sm text-canopy-off placeholder-canopy-offDim/60'
            />
            <button
              type='button'
              onClick={handleConvertToStakingProvider}
              disabled={
                transactionStatus === 'pending' || alreadyHasDelegationContract
              }
              className='rounded-[8px] bg-brand px-4 py-[11px] text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {transactionStatus === 'pending'
                ? 'Sending…'
                : 'Confirm conversion'}
            </button>
          </ActionCard>

          <ActionCard
            title='Remove stake'
            description='Below 2,500 per node, that node is demoted to an observer. Withdrawing only the excess stake above a node without taking it offline is a separate, real chain feature this wallet does not expose yet.'
            isOpen={openPanel === 'removeStake'}
            onToggle={() => togglePanel('removeStake')}
            actionLabel='Remove'
            disabled={nodeCount === 0}
            disabledReason='Add a validator node first'
            variant='destructive'
          >
            {nodes?.map((node) => (
              <label
                key={node.bls}
                className='flex items-center gap-2 text-sm text-canopy-off'
              >
                <input
                  type='checkbox'
                  checked={selectedBlsKeys.includes(node.bls)}
                  onChange={() => toggleBlsKey(node.bls)}
                  className='accent-brand'
                />
                {node.name || truncateBls(node.bls)}
              </label>
            ))}
            <button
              type='button'
              onClick={handleRemoveStake}
              disabled={
                selectedBlsKeys.length === 0 || transactionStatus === 'pending'
              }
              className='rounded-[8px] border border-danger-600/40 bg-transparent px-4 py-[11px] text-sm font-medium text-danger-400 hover:bg-danger-950 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {transactionStatus === 'pending' ? 'Sending…' : 'Confirm removal'}
            </button>
          </ActionCard>
        </div>

        <div className='mt-5 rounded-[14px] border border-canopy-line bg-canopy-bg2'>
          <div className='flex items-center justify-between px-5 pb-3.5 pt-[18px]'>
            <h2 className='text-base font-medium text-canopy-off'>
              Keys
              <span className='ml-1.5 font-canopyMono text-xs font-normal text-canopy-offDim'>
                {nodeCount}
              </span>
            </h2>
            <button
              type='button'
              onClick={() => togglePanel('addNodes')}
              className='rounded-[8px] bg-brand px-4 py-2 text-[13px] font-semibold text-neutral-900 hover:opacity-90'
            >
              Add nodes
            </button>
          </div>
          <div className='grid grid-cols-[2fr_0.6fr_1fr_1fr] gap-4 border-t border-canopy-line px-5 py-[11px] font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
            <span>Node</span>
            <span>Shard</span>
            <span>Status</span>
            <span className='text-right'>Stake</span>
          </div>
          {nodes?.map((node) => (
            <div
              key={node.bls}
              className='grid grid-cols-[2fr_0.6fr_1fr_1fr] items-center gap-4 border-t border-canopy-line px-5 py-[13px] text-sm'
            >
              <span className='truncate font-canopyMono text-[13px] text-canopy-off'>
                {node.name || truncateBls(node.bls)}
              </span>
              <span className='text-canopy-offDim'>
                {node.shard === 4294967295 ? 'Meta' : node.shard}
              </span>
              <span className='flex items-center gap-2 text-canopy-off'>
                <span
                  className={classNames('h-[7px] w-[7px] rounded-full', {
                    'bg-brand': node.online,
                    'bg-neutral-500': !node.online
                  })}
                />
                {node.status} · {node.online ? 'online' : 'offline'}
              </span>
              <span className='text-right text-canopy-off'>
                {formatEgldNumber(
                  new BigNumber(node.stake).plus(new BigNumber(node.topUp))
                )}{' '}
                <span className='text-canopy-offDim'>{egldLabel}</span>
              </span>
            </div>
          ))}
          {!isLoadingNodes && nodeCount === 0 && (
            <div className='border-t border-canopy-line px-5 py-6 text-center text-sm text-canopy-offDim'>
              No validator keys available! Use the button above to add validator
              keys to your account.
            </div>
          )}
        </div>
      </div>

      {openPanel === 'addNodes' && (
        <AddNodesModal
          onClose={() => setOpenPanel(null)}
          address={address}
          chainId={chainId}
          egldLabel={egldLabel}
          numDecimals={numDecimals}
          accountBalance={account.balance}
          currentStakeFormatted={formatEgld(totalStake)}
        />
      )}
    </AuthRedirectWrapper>
  );
};
