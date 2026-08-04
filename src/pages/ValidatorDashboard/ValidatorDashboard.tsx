import { useState } from 'react';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import { useNavigate } from 'react-router-dom';
import { useSendTransactions } from 'hooks';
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
  useGetEconomicsQuery,
  useGetNetworkStakedTotalQuery,
  useGetNodesByOwnerQuery,
  useGetNodesCountQuery
} from 'redux/endpoints';
import { AuthRedirectWrapper } from 'wrappers';
import { ActionCard } from './components/ActionCard';
import { parseValidatorKeysFile } from './helpers/parseValidatorKeysFile';

// Real MultiversX network economics (systemSmartContractsConfig.toml,
// confirmed against our own LDevnet config this session):
// GenesisNodePrice = 2500 xEGLD -- the minimum stake required per validator
// node, enforced by the staking system smart contract itself.
const GENESIS_NODE_PRICE_EGLD = 2500;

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
  const { address } = useGetAccountInfo();
  const {
    network: { chainId, egldLabel, decimals }
  } = useGetNetworkConfig();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { sendTransactions, transactionStatus } = useSendTransactions();

  const { data: nodes, isLoading: isLoadingNodes } =
    useGetNodesByOwnerQuery(address);
  const { data: economics } = useGetEconomicsQuery();
  const { data: queueSize } = useGetNodesCountQuery({ status: 'waiting' });
  const { data: eligibleCount } = useGetNodesCountQuery({ status: 'eligible' });
  const { data: networkStakedTotal } = useGetNetworkStakedTotalQuery();

  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const togglePanel = (panel: OpenPanel) =>
    setOpenPanel((current) => (current === panel ? null : panel));

  const [keysFile, setKeysFile] = useState<File | null>(null);
  const [parsedNodeCount, setParsedNodeCount] = useState(0);
  const [formError, setFormError] = useState('');
  const [rewardsAddressInput, setRewardsAddressInput] = useState('');
  const [topUpAmount, setTopUpAmount] = useState('');
  const [selectedBlsKeys, setSelectedBlsKeys] = useState<string[]>([]);
  const [changeRewardsAddress, setChangeRewardsAddress] = useState('');
  const [maxCap, setMaxCap] = useState('');
  const [serviceFee, setServiceFee] = useState('');

  const factory = new ValidatorsTransactionsFactory({
    config: new TransactionsFactoryConfig({ chainID: chainId })
  });

  const totalStake =
    nodes?.reduce(
      (sum, node) =>
        sum.plus(new BigNumber(node.stake)).plus(new BigNumber(node.topUp)),
      new BigNumber(0)
    ) ?? new BigNumber(0);

  const nodeCount = nodes?.length ?? 0;
  const computedApy = economics?.baseApr
    ? (economics.baseApr * 100).toFixed(2)
    : null;
  const networkPercentage =
    networkStakedTotal && totalStake.isGreaterThan(0)
      ? totalStake
          .dividedBy(new BigNumber(networkStakedTotal))
          .multipliedBy(100)
          .toFixed(4)
      : '0.00';

  const formatEgld = (value: BigNumber.Value) =>
    `${formatAmount({
      input: new BigNumber(value).toFixed(0),
      decimals: numDecimals,
      digits: 4,
      addCommas: true,
      showLastNonZeroDecimal: false
    })} ${egldLabel}`;

  const resetForms = () => {
    setKeysFile(null);
    setParsedNodeCount(0);
    setFormError('');
    setRewardsAddressInput('');
    setTopUpAmount('');
    setSelectedBlsKeys([]);
    setChangeRewardsAddress('');
    setMaxCap('');
    setServiceFee('');
    setOpenPanel(null);
  };

  const handleFileChange = async (file: File | null) => {
    setKeysFile(file);
    setFormError('');
    setParsedNodeCount(0);
    if (!file) {
      return;
    }
    try {
      const signers = await parseValidatorKeysFile(file);
      setParsedNodeCount(signers.getNumOfNodes());
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not read this file.'
      );
    }
  };

  const handleAddNodes = async () => {
    if (!keysFile || parsedNodeCount === 0) {
      return;
    }
    if (rewardsAddressInput && !addressIsValid(rewardsAddressInput)) {
      setFormError('Rewards address is invalid');
      return;
    }
    try {
      const signers = await parseValidatorKeysFile(keysFile);
      const amount =
        BigInt(GENESIS_NODE_PRICE_EGLD) *
        BigInt(signers.getNumOfNodes()) *
        10n ** BigInt(numDecimals);
      const transaction = await factory.createTransactionForStaking(
        new Address(address),
        {
          validatorsFile: signers,
          amount,
          rewardsAddress: rewardsAddressInput
            ? new Address(rewardsAddressInput)
            : undefined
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

  const handleTopUp = async () => {
    try {
      const amount = BigInt(parseAmount(topUpAmount || '0', numDecimals));
      const transaction = await factory.createTransactionForToppingUp(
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

  const handleRemoveStake = async () => {
    try {
      const publicKeys = selectedBlsKeys.map(
        (hex) => new ValidatorPublicKey(Buffer.from(hex, 'hex'))
      );
      const transaction = await factory.createTransactionForUnstaking(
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
      const transaction =
        await factory.createTransactionForChangingRewardsAddress(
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
    try {
      const transaction =
        await factory.createTransactionForNewDelegationContractFromValidatorData(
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
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center gap-4'>
          <button
            aria-label='Back'
            className='flex h-10 w-10 items-center justify-center rounded-full border border-neutral-700 text-neutral-300 hover:text-neutral-100'
            onClick={() => navigate(RouteNamesEnum.dashboard)}
            type='button'
          >
            <FontAwesomeIcon icon={faArrowLeft} className='h-4 w-4' />
          </button>
          <div>
            <h1 className='text-3xl font-semibold text-neutral-100'>
              Validator Keys
            </h1>
            <p className='mt-1 max-w-2xl text-sm text-neutral-500'>
              Manage your stake and validator keys below. Track the status of
              your validator keys and administrate the staking amounts of your
              nodes.
            </p>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6'>
          <div className='rounded-medium bg-neutral-825 p-4'>
            <p className='text-xs text-neutral-500'>Your Stake Balance</p>
            <p className='text-lg text-neutral-100'>{formatEgld(totalStake)}</p>
          </div>
          <div className='rounded-medium bg-neutral-825 p-4'>
            <p className='text-xs text-neutral-500'>Number of Nodes</p>
            <p className='text-lg text-neutral-100'>{nodeCount}</p>
          </div>
          <div className='rounded-medium bg-neutral-825 p-4'>
            <p className='text-xs text-neutral-500'>Network Percentage</p>
            <p className='text-lg text-neutral-100'>{networkPercentage}%</p>
          </div>
          <div className='rounded-medium bg-neutral-825 p-4'>
            <p className='text-xs text-neutral-500'>Computed APY</p>
            <p className='text-lg text-neutral-100'>
              {computedApy ? `${computedApy}%` : '—'}
            </p>
          </div>
          <div className='rounded-medium bg-neutral-825 p-4'>
            <p className='text-xs text-neutral-500'>Queue Size</p>
            <p className='text-lg text-neutral-100'>{queueSize ?? '—'}</p>
          </div>
          <div className='rounded-medium bg-neutral-825 p-4'>
            <p className='text-xs text-neutral-500'>Active Validators</p>
            <p className='text-lg text-neutral-100'>
              {eligibleCount ?? '—'}
              {eligibleCount !== undefined && queueSize !== undefined
                ? ` / ${eligibleCount + queueSize}`
                : ''}
            </p>
          </div>
        </div>

        {formError && (
          <div className='rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
            {formError}
          </div>
        )}

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          <ActionCard
            title='Add Nodes'
            description='Upload your validator key file to stake new nodes. Minimum stake is 2,500 xEGLD per node.'
            isOpen={openPanel === 'addNodes'}
            onToggle={() => togglePanel('addNodes')}
            actionLabel='Add Nodes'
          >
            <input
              type='file'
              accept='.pem'
              onChange={(event) =>
                handleFileChange(event.target.files?.[0] ?? null)
              }
              className='text-sm text-neutral-300'
            />
            {parsedNodeCount > 0 && (
              <p className='text-sm text-neutral-400'>
                {parsedNodeCount} node(s) found — requires{' '}
                {formatEgld(
                  (
                    BigInt(GENESIS_NODE_PRICE_EGLD) *
                    BigInt(parsedNodeCount) *
                    10n ** BigInt(numDecimals)
                  ).toString()
                )}
                .
              </p>
            )}
            <input
              placeholder='Rewards address (optional)'
              value={rewardsAddressInput}
              onChange={(event) => setRewardsAddressInput(event.target.value)}
              className='rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
            />
            <button
              type='button'
              onClick={handleAddNodes}
              disabled={
                parsedNodeCount === 0 || transactionStatus === 'pending'
              }
              className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
            >
              {transactionStatus === 'pending' ? 'Sending...' : 'Confirm stake'}
            </button>
          </ActionCard>

          <ActionCard
            title='Top Up'
            description='Top up your balance and receive extra claimable rewards, based on the updated percentage returns.'
            isOpen={openPanel === 'topUp'}
            onToggle={() => togglePanel('topUp')}
            actionLabel='Top Up'
            disabled={nodeCount === 0}
            disabledReason='Add a validator node first'
          >
            <input
              placeholder={`Amount (${egldLabel})`}
              value={topUpAmount}
              onChange={(event) => setTopUpAmount(event.target.value)}
              className='rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
            />
            <button
              type='button'
              onClick={handleTopUp}
              disabled={!topUpAmount || transactionStatus === 'pending'}
              className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
            >
              {transactionStatus === 'pending'
                ? 'Sending...'
                : 'Confirm top up'}
            </button>
          </ActionCard>

          <ActionCard
            title='Remove Stake'
            description='Removing stake from your account will demote your node to a mere observer, should the amount be below the minimum required.'
            isOpen={openPanel === 'removeStake'}
            onToggle={() => togglePanel('removeStake')}
            actionLabel='Remove Stake'
            disabled={nodeCount === 0}
            disabledReason='Add a validator node first'
          >
            {nodes?.map((node) => (
              <label
                key={node.bls}
                className='flex items-center gap-2 text-sm text-neutral-300'
              >
                <input
                  type='checkbox'
                  checked={selectedBlsKeys.includes(node.bls)}
                  onChange={() => toggleBlsKey(node.bls)}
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
              className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
            >
              {transactionStatus === 'pending'
                ? 'Sending...'
                : 'Confirm removal'}
            </button>
          </ActionCard>

          <ActionCard
            title='Change Rewards Address'
            description='By default, the node rewards address belongs to the same user address, but this can be changed to a different address.'
            isOpen={openPanel === 'changeRewards'}
            onToggle={() => togglePanel('changeRewards')}
            actionLabel='Change Rewards Address'
            disabled={nodeCount === 0}
            disabledReason='Add a validator node first'
          >
            <input
              placeholder='New rewards address'
              value={changeRewardsAddress}
              onChange={(event) => setChangeRewardsAddress(event.target.value)}
              className='rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
            />
            <button
              type='button'
              onClick={handleChangeRewardsAddress}
              disabled={
                !changeRewardsAddress || transactionStatus === 'pending'
              }
              className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
            >
              {transactionStatus === 'pending'
                ? 'Sending...'
                : 'Confirm change'}
            </button>
          </ActionCard>
        </div>

        <ActionCard
          title='Convert to Staking Provider'
          description='Deploy a delegation contract from your existing validator keys, creating a new staking provider.'
          isOpen={openPanel === 'convert'}
          onToggle={() => togglePanel('convert')}
          actionLabel='Convert Now'
          disabled={nodeCount === 0}
          disabledReason='Add a validator node first'
        >
          <input
            placeholder={`Max delegation cap (${egldLabel}, 0 = uncapped)`}
            value={maxCap}
            onChange={(event) => setMaxCap(event.target.value)}
            className='rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
          />
          <input
            placeholder='Service fee (%)'
            value={serviceFee}
            onChange={(event) => setServiceFee(event.target.value)}
            className='rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600'
          />
          <button
            type='button'
            onClick={handleConvertToStakingProvider}
            disabled={transactionStatus === 'pending'}
            className='rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
          >
            {transactionStatus === 'pending'
              ? 'Sending...'
              : 'Confirm conversion'}
          </button>
        </ActionCard>

        <div className='rounded-medium bg-neutral-900'>
          <div className='flex items-center justify-between border-b border-neutral-800 px-4 py-3'>
            <h2 className='text-base font-medium text-neutral-100'>
              Your Validator Keys
            </h2>
          </div>
          <div className='grid grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-4 border-b border-neutral-800 px-4 py-3 text-xs text-neutral-500'>
            <span>Node</span>
            <span>Shard</span>
            <span>Status</span>
            <span>Online</span>
            <span>Stake</span>
          </div>
          {nodes?.map((node) => (
            <div
              key={node.bls}
              className='grid grid-cols-[2fr_1fr_1fr_1fr_1fr] items-center gap-4 border-b border-neutral-850 px-4 py-3 text-sm last:border-b-0'
            >
              <span className='truncate text-neutral-200'>
                {node.name || truncateBls(node.bls)}
              </span>
              <span className='text-neutral-400'>
                {node.shard === 4294967295 ? 'Meta' : node.shard}
              </span>
              <span className='text-neutral-400'>{node.status}</span>
              <span className={node.online ? 'text-brand' : 'text-neutral-500'}>
                {node.online ? 'Online' : 'Offline'}
              </span>
              <span className='text-neutral-200'>
                {formatEgld(
                  new BigNumber(node.stake).plus(new BigNumber(node.topUp))
                )}
              </span>
            </div>
          ))}
          {!isLoadingNodes && nodeCount === 0 && (
            <div className='px-4 py-6 text-center text-sm text-neutral-500'>
              No validator keys available! Use the button above to add validator
              keys to your account.
            </div>
          )}
        </div>
      </div>
    </AuthRedirectWrapper>
  );
};
