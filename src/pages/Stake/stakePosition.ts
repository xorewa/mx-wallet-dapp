import {
  Address,
  DelegationTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import type {
  AccountDelegationType,
  StakingProviderType
} from 'redux/endpoints';

export type StakeAction = 'unstake' | 'claim' | 'redelegate' | 'withdraw';

// The current Mainnet and Devnet staking management screens use these exact
// execution limits for their delegation-contract operations.
export const STAKE_ACTION_GAS = 12000000n;
export const STAKE_CLAIM_GAS = 2000000n;

const amountOf = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new Error('Staking amount data is unavailable.');
  }
  return BigInt(value);
};

export const readStakeAmount = (input: string, decimals: number) => {
  if (
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 36 ||
    !/^\d+(?:\.\d+)?$/.test(input)
  )
    throw new Error('Enter a valid amount.');
  const [whole, fraction = ''] = input.split('.');
  if (fraction.length > decimals)
    throw new Error('Amount has too many decimal places.');
  const value =
    BigInt(whole) * 10n ** BigInt(decimals) +
    BigInt(fraction.padEnd(decimals, '0') || '0');
  if (value <= 0n) throw new Error('Amount must be greater than zero.');
  return value;
};

export const stakeCapabilities = (
  position: AccountDelegationType,
  provider?: StakingProviderType
) => {
  const active = amountOf(position.userActiveStake);
  const reward = amountOf(position.claimableRewards);
  const unbondable = amountOf(position.userUnBondable);
  const canRedelegate =
    reward > 0n &&
    Boolean(provider) &&
    (!provider?.checkCapOnRedelegate ||
      provider.maxDelegationCap === '0' ||
      (provider.maxRedelegateAmountAllowed !== undefined &&
        reward <= amountOf(provider.maxRedelegateAmountAllowed)));
  return {
    unstake: active > 0n,
    claim: reward > 0n,
    redelegate: canRedelegate,
    withdraw:
      unbondable > 0n &&
      (!position.userUndelegatedList ||
        position.userUndelegatedList.some((item) => item.seconds === 0))
  };
};

export const validateStakeAction = (
  position: AccountDelegationType,
  provider: StakingProviderType | undefined,
  action: StakeAction,
  input: string,
  decimals: number,
  minDelegation?: string
) => {
  if (!stakeCapabilities(position, provider)[action]) {
    throw new Error('This staking operation is not available.');
  }
  if (action !== 'unstake') return 0n;
  if (!minDelegation) throw new Error('Minimum delegation is unavailable.');
  const minimum = amountOf(minDelegation);
  const active = amountOf(position.userActiveStake);
  const amount = readStakeAmount(input, decimals);
  if (amount > active) throw new Error('Amount exceeds active stake.');
  if (active >= minimum && amount < minimum)
    throw new Error('Amount is below the minimum delegation.');
  const remaining = active - amount;
  if (remaining !== 0n && remaining < minimum)
    throw new Error('Remain at the minimum delegation or unstake all.');
  return amount;
};

export const createStakePositionTransaction = async ({
  address,
  position,
  provider,
  action,
  input,
  decimals,
  minDelegation,
  chainId
}: {
  address: string;
  position: AccountDelegationType;
  provider?: StakingProviderType;
  action: StakeAction;
  input: string;
  decimals: number;
  minDelegation?: string;
  chainId: string;
}) => {
  const sender = Address.newFromBech32(address);
  const delegationContract = Address.newFromBech32(position.contract);
  if (
    delegationContract.equals(Address.Zero()) ||
    !delegationContract.isSmartContract() ||
    delegationContract.getHrp() !== sender.getHrp()
  ) {
    throw new Error('Invalid delegation contract address.');
  }
  if (position.address !== sender.toBech32())
    throw new Error('Staking position belongs to another account.');
  const amount = validateStakeAction(
    position,
    provider,
    action,
    input,
    decimals,
    minDelegation
  );
  const factory = new DelegationTransactionsFactory({
    config: new TransactionsFactoryConfig({ chainID: chainId })
  });
  const options = { delegationContract };
  const transaction =
    action === 'unstake'
      ? await factory.createTransactionForUndelegating(sender, {
          ...options,
          amount
        })
      : action === 'claim'
      ? await factory.createTransactionForClaimingRewards(sender, options)
      : action === 'redelegate'
      ? await factory.createTransactionForRedelegatingRewards(sender, options)
      : await factory.createTransactionForWithdrawing(sender, options);
  transaction.gasLimit =
    action === 'claim' ? STAKE_CLAIM_GAS : STAKE_ACTION_GAS;
  return transaction;
};
