import {
  Address,
  Transaction,
  TransactionsFactoryConfig,
  ValidatorPublicKey
} from 'lib/sdkCore';
import { ValidatorsTransactionsFactory } from 'lib/sdkCoreValidators';

import { readStakeAmount } from 'pages/Stake/stakePosition';
import type {
  ValidatorKeyPosition,
  ValidatorStakeSnapshot
} from 'redux/endpoints';

export type ValidatorKeyAction = 'unstake' | 'restake' | 'unbond' | 'unjail';

// Both current MultiversX wallet networks use these values for validator
// management. They are native atomic units, not display-token quantities.
export const VALIDATOR_UNJAIL_FEE = 2500000000000000000n;
export const VALIDATOR_STAKE_PER_KEY = 2500000000000000000000n;
const NODE_ACTION_GAS = 6000000n;
const RESTAKE_GAS = 48000000n;
const MAX_STAKE_TX_GAS = 600000000n;
const KEY_PATTERN = /^[0-9a-f]{192}$/i;

const readAmount = (amount: string) => {
  if (typeof amount !== 'string' || !/^\d+$/.test(amount))
    throw new Error('Validator stake or balance is unavailable.');
  return BigInt(amount);
};

const isUnbondable = (key: ValidatorKeyPosition) =>
  key.remainingUnBondPeriod === undefined ||
  key.remainingUnBondPeriod === 0 ||
  key.remainingUnBondPeriod === '0';

export const validatorKeyActions = (
  key: ValidatorKeyPosition
): ValidatorKeyAction[] => {
  if (!KEY_PATTERN.test(key.blsKey)) return [];
  switch (key.status) {
    case 'staked':
    case 'queued':
      return ['unstake'];
    case 'unStaked':
      return isUnbondable(key) ? ['restake', 'unbond'] : ['restake'];
    case 'jailed':
      return ['unjail'];
    default:
      return [];
  }
};

export const prepareValidatorKeyAction = async ({
  address,
  chainId,
  action,
  selectedKeys,
  currentKeys,
  totalStaked,
  balance
}: {
  address: string;
  chainId: string;
  action: ValidatorKeyAction;
  selectedKeys: string[];
  currentKeys: ValidatorKeyPosition[];
  totalStaked: string;
  balance: string;
}) => {
  const sender = Address.newFromBech32(address);
  if (
    !selectedKeys.length ||
    new Set(selectedKeys.map((key) => key.toLowerCase())).size !==
      selectedKeys.length
  )
    throw new Error('Select distinct validator keys.');
  const keys = selectedKeys.map((selected) => {
    const matching = currentKeys.filter(
      (key) => key.blsKey.toLowerCase() === selected.toLowerCase()
    );
    if (
      matching.length !== 1 ||
      !validatorKeyActions(matching[0]).includes(action)
    )
      throw new Error(
        'The selected validator key is no longer eligible for this action.'
      );
    return new ValidatorPublicKey(Buffer.from(matching[0].blsKey, 'hex'));
  });
  const count = BigInt(keys.length);
  const amount = action === 'unjail' ? VALIDATOR_UNJAIL_FEE * count : 0n;
  if (action === 'restake') {
    const activeCount = BigInt(
      currentKeys.filter((key) =>
        ['staked', 'queued', 'jailed'].includes(key.status)
      ).length
    );
    if (
      readAmount(totalStaked) <
      (count + activeCount) * VALIDATOR_STAKE_PER_KEY
    )
      throw new Error(
        'Total stake is below the required stake for the selected validator keys.'
      );
  }
  if (action === 'unjail' && readAmount(balance) < amount)
    throw new Error('Insufficient balance for the unjail fee.');
  const config = new TransactionsFactoryConfig({ chainID: chainId });
  config.addressHrp = sender.getHrp();
  const factory = new ValidatorsTransactionsFactory({ config });
  let tx;
  switch (action) {
    case 'unstake':
      tx = await factory.createTransactionForUnstakingNodes(sender, {
        publicKeys: keys
      });
      break;
    case 'restake':
      tx = await factory.createTransactionForRestakingUnstakedNodes(sender, {
        publicKeys: keys
      });
      break;
    case 'unbond':
      tx = await factory.createTransactionForUnbondingNodes(sender, {
        publicKeys: keys
      });
      break;
    case 'unjail':
      tx = await factory.createTransactionForUnjailing(sender, {
        publicKeys: keys,
        amount
      });
      // SDK 16's unjailing builder currently does not apply options.amount
      // to the transaction; the upstream UI explicitly transfers this fee.
      tx.value = amount;
      break;
  }
  const restakeGas = RESTAKE_GAS + config.minGasLimit * (count - 1n);
  tx.gasLimit =
    action === 'restake'
      ? restakeGas > MAX_STAKE_TX_GAS
        ? MAX_STAKE_TX_GAS
        : restakeGas
      : config.minGasLimit + NODE_ACTION_GAS * count;
  return tx;
};

const MIN_DEPOSIT = 1250000000000000000000n;
const MIN_UNSTAKE = 1000000000000000000n;
const STAKING_CONTRACT_HEX =
  '000000000000000000010000000000000000000000000000000000000001ffff';

export const availableValidatorStake = (
  snapshot: ValidatorStakeSnapshot,
  keys: ValidatorKeyPosition[]
) => {
  const total = readAmount(snapshot.totalStaked);
  return keys.length ? (total > MIN_DEPOSIT ? total - MIN_DEPOSIT : 0n) : total;
};

export const withdrawableValidatorStake = (
  snapshot: ValidatorStakeSnapshot,
  keys: ValidatorKeyPosition[],
  now: number
) => {
  const matured = (snapshot.unstakedTokens ?? []).reduce((sum, entry) => {
    const amount = readAmount(entry.amount);
    if (
      entry.expires !== undefined &&
      (!Number.isSafeInteger(entry.expires) || entry.expires < 0)
    )
      throw new Error('Invalid withdrawal expiry.');
    return !entry.expires || entry.expires <= now ? sum + amount : sum;
  }, 0n);
  return keys.length && readAmount(snapshot.totalStaked) < MIN_DEPOSIT
    ? 0n
    : matured;
};

export const prepareValidatorTokenAction = async ({
  address,
  chainId,
  action,
  snapshot,
  keys,
  input,
  decimals,
  reviewedWithdrawal,
  now
}: {
  address: string;
  chainId: string;
  action: 'unstakeTokens' | 'withdrawTokens';
  snapshot: ValidatorStakeSnapshot;
  keys: ValidatorKeyPosition[];
  input: string;
  decimals: number;
  reviewedWithdrawal?: bigint;
  now: number;
}) => {
  const sender = Address.newFromBech32(address);
  const config = new TransactionsFactoryConfig({ chainID: chainId });
  config.addressHrp = sender.getHrp();
  if (action === 'unstakeTokens') {
    const amount = readStakeAmount(input, decimals);
    if (amount < MIN_UNSTAKE)
      throw new Error('Minimum unstake amount is 1 native token.');
    if (amount > availableValidatorStake(snapshot, keys))
      throw new Error(
        'Amount exceeds available stake after retaining the minimum deposit.'
      );
    const factory = new ValidatorsTransactionsFactory({ config });
    const tx = await factory.createTransactionForUnstakingTokens(sender, {
      amount
    });
    tx.gasLimit = NODE_ACTION_GAS;
    return tx;
  }
  const amount = withdrawableValidatorStake(snapshot, keys, now);
  if (!amount || amount !== reviewedWithdrawal)
    throw new Error('Withdrawable stake changed. Review the amount again.');
  // The deployed upstream wallet uses the no-argument unBondTokens call
  // to withdraw all matured tokens, not the SDK's amount argument variant.
  return new Transaction({
    sender,
    receiver: Address.newFromHex(STAKING_CONTRACT_HEX, sender.getHrp()),
    chainID: chainId,
    data: Buffer.from('unBondTokens'),
    gasLimit: NODE_ACTION_GAS
  });
};
