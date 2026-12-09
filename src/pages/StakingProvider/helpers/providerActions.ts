import {
  Address,
  DelegationTransactionsFactory,
  Transaction,
  TransactionsFactoryConfig,
  ValidatorPublicKey
} from 'lib/sdkCore';
import { readStakeAmount } from 'pages/Stake/stakePosition';
import {
  VALIDATOR_STAKE_PER_KEY,
  VALIDATOR_UNJAIL_FEE,
  validatorKeyActions
} from 'pages/ValidatorDashboard/helpers/validatorKeyActions';
import type {
  ValidatorKeyPosition,
  StakingProviderType
} from 'redux/endpoints';

export type ProviderNodeAction =
  | 'stake'
  | 'unstake'
  | 'restake'
  | 'unbond'
  | 'unjail'
  | 'remove';
export type ProviderOperation =
  | { action: ProviderNodeAction; keys: string[] }
  | { action: 'add'; proofs: Array<{ key: string; signature: Uint8Array }> }
  | { action: 'fee'; input: string }
  | { action: 'cap'; input: string }
  | { action: 'capCheck'; enabled: boolean }
  | { action: 'metadata'; name: string; website: string; identifier: string };

export const providerNodeActions = (
  node: ValidatorKeyPosition
): ProviderNodeAction[] => {
  if (!/^[0-9a-f]{192}$/i.test(node.blsKey)) return [];
  return node.status === 'notStaked'
    ? ['stake', 'remove']
    : validatorKeyActions(node);
};

const atomic = (input: string) => {
  if (typeof input !== 'string' || !/^\d+$/.test(input))
    throw new Error('Provider stake data unavailable.');
  return BigInt(input);
};
const providerAddress = (owner: string, provider: StakingProviderType) => {
  const sender = Address.newFromBech32(owner);
  const contract = Address.newFromBech32(provider.provider);
  if (
    provider.owner !== owner ||
    !contract.isSmartContract() ||
    contract.equals(Address.Zero()) ||
    contract.getHrp() !== sender.getHrp()
  )
    throw new Error('The active account does not own this provider.');
  return { sender, contract };
};
export const prepareProviderOperation = async ({
  owner,
  chainId,
  provider,
  nodes,
  operation,
  decimals,
  balance
}: {
  owner: string;
  chainId: string;
  provider: StakingProviderType;
  nodes: ValidatorKeyPosition[];
  operation: ProviderOperation;
  decimals: number;
  balance: string;
}) => {
  const { sender, contract } = providerAddress(owner, provider);
  const config = new TransactionsFactoryConfig({ chainID: chainId });
  config.addressHrp = sender.getHrp();
  const factory = new DelegationTransactionsFactory({ config });
  const opts = { delegationContract: contract };
  let tx: Transaction;
  if (operation.action === 'fee') {
    if (!/^\d+(?:\.\d{1,2})?$/.test(operation.input))
      throw new Error('Enter a fee from 0 to 100% with up to two decimals.');
    const fee = /^0+(?:\.0+)?$/.test(operation.input)
      ? 0n
      : readStakeAmount(operation.input, 2);
    if (fee > 10000n) throw new Error('Service fee must be at most 100%.');
    tx = await factory.createTransactionForChangingServiceFee(sender, {
      ...opts,
      serviceFee: fee
    });
    if (fee === 0n) tx.data = Buffer.from('changeServiceFee@00');
  } else if (operation.action === 'cap') {
    const cap = /^0+(?:\.0+)?$/.test(operation.input)
      ? 0n
      : readStakeAmount(operation.input, decimals);
    if (cap !== 0n && cap < atomic(provider.locked))
      throw new Error('Delegation cap must cover current locked stake.');
    tx = await factory.createTransactionForModifyingDelegationCap(sender, {
      ...opts,
      delegationCap: cap
    });
    if (cap === 0n) tx.data = Buffer.from('modifyTotalDelegationCap@00');
  } else if (operation.action === 'capCheck') {
    tx = operation.enabled
      ? await factory.createTransactionForSettingCapCheckOnRedelegateRewards(
          sender,
          opts
        )
      : await factory.createTransactionForUnsettingCapCheckOnRedelegateRewards(
          sender,
          opts
        );
  } else if (operation.action === 'metadata') {
    if (!operation.name.trim()) throw new Error('Enter a provider name.');
    tx = await factory.createTransactionForSettingMetadata(sender, {
      ...opts,
      name: operation.name.trim(),
      website: operation.website.trim(),
      identifier: operation.identifier.trim()
    });
  } else if (operation.action === 'add') {
    const { proofs } = operation;
    const ids = proofs.map((p) => p.key.toLowerCase());
    if (
      !ids.length ||
      new Set(ids).size !== ids.length ||
      proofs.some(
        (p) => !/^[0-9a-f]{192}$/i.test(p.key) || p.signature.length !== 48
      ) ||
      nodes.some((n) => ids.includes(n.blsKey.toLowerCase()))
    )
      throw new Error('Select distinct, unregistered validator keys.');
    tx = await factory.createTransactionForAddingNodes(sender, {
      ...opts,
      publicKeys: proofs.map(
        (p) => new ValidatorPublicKey(Buffer.from(p.key, 'hex'))
      ),
      signedMessages: proofs.map((p) => p.signature)
    });
    tx.gasLimit = 7050000n * BigInt(ids.length);
    return tx;
  } else {
    if (
      !operation.keys.length ||
      new Set(operation.keys).size !== operation.keys.length
    )
      throw new Error('Select distinct provider nodes.');
    const publicKeys = operation.keys.map((id) => {
      const matching = nodes.filter((n) => n.blsKey === id);
      if (
        matching.length !== 1 ||
        !providerNodeActions(matching[0]).includes(operation.action)
      )
        throw new Error('The selected provider node is no longer eligible.');
      return new ValidatorPublicKey(Buffer.from(id, 'hex'));
    });
    const count = BigInt(publicKeys.length);
    const amount = VALIDATOR_UNJAIL_FEE * count;
    if (operation.action === 'stake' || operation.action === 'restake') {
      const active = BigInt(
        nodes.filter((n) => ['staked', 'queued', 'jailed'].includes(n.status))
          .length
      );
      if (atomic(provider.locked) < (active + count) * VALIDATOR_STAKE_PER_KEY)
        throw new Error('Contract stake is insufficient for selected nodes.');
    }
    if (operation.action === 'unjail' && atomic(balance) < amount)
      throw new Error('Balance is insufficient for unjail fees.');
    const keyOptions = { ...opts, publicKeys };
    switch (operation.action) {
      case 'stake':
        tx = await factory.createTransactionForStakingNodes(sender, keyOptions);
        break;
      case 'unstake':
        tx = await factory.createTransactionForUnstakingNodes(
          sender,
          keyOptions
        );
        break;
      case 'restake':
        // The SDK does not currently expose this delegation endpoint.
        tx = new Transaction({
          sender,
          receiver: contract,
          chainID: chainId,
          gasLimit: 0n,
          data: Buffer.from('reStakeUnStakedNodes@' + operation.keys.join('@'))
        });
        break;
      case 'unbond':
        tx = await factory.createTransactionForUnbondingNodes(
          sender,
          keyOptions
        );
        break;
      case 'unjail':
        tx = await factory.createTransactionForUnjailingNodes(sender, {
          ...keyOptions,
          amount
        });
        break;
      case 'remove':
        tx = await factory.createTransactionForRemovingNodes(
          sender,
          keyOptions
        );
        break;
    }
    tx.gasLimit =
      (operation.action === 'stake' || operation.action === 'restake'
        ? 49050000n
        : 7050000n) * count;
    return tx;
  }
  tx.gasLimit = 6000000n;
  return tx;
};
