import { SendTransferExecuteEsdt, TokenTransfer } from '@multiversx/sdk-core';
import {
  Address,
  ApiNetworkProvider,
  FullMultisigAction,
  GasLimitEstimator,
  MultisigActionEnum,
  MultisigTransactionsFactory,
  SendTransferExecuteEgld,
  SmartContractTransactionsFactory,
  TransactionsFactoryConfig,
  UserRoleEnum
} from 'lib/sdkCore';
import {
  AssetOperation,
  aggregateTokenPayments,
  checkTokenPayments,
  isAssetOperation,
  prepareAssetOperation,
  validateAssetOperation
} from './assetOperations';
import { Board, multisigAbi, readBoard } from './board';

export type ProposalKind =
  | 'addMember'
  | 'addProposer'
  | 'removeUser'
  | 'changeQuorum'
  | 'transfer'
  | 'deposit';
export type ActionKind =
  | 'sign'
  | 'unsign'
  | 'perform'
  | 'signAndPerform'
  | 'discard';
export type BatchKind =
  | 'signBatch'
  | 'unsignBatch'
  | 'performBatch'
  | 'signBatchAndPerform'
  | 'discardBatch';
export type Proposal = {
  kind: ProposalKind;
  target: string;
  value: string;
};
export type Operation =
  | Proposal
  | AssetOperation
  | {
      kind: ActionKind;
      actionId: number;
    }
  | { kind: BatchKind; groupId: number };

export const serializeReview = (value: unknown) =>
  JSON.stringify(
    value,
    (_, item) =>
      typeof item === 'bigint'
        ? item.toString()
        : item instanceof Address
        ? item.toBech32()
        : item instanceof Uint8Array
        ? '0x' + Buffer.from(item).toString('hex')
        : item,
    2
  );

const supportedAction = (action: FullMultisigAction) => {
  const data = action.actionData as any;
  switch (action.actionData.type) {
    case MultisigActionEnum.AddBoardMember:
    case MultisigActionEnum.AddProposer:
    case MultisigActionEnum.RemoveUser:
      return (
        data.address instanceof Address && !data.address.equals(Address.Zero())
      );
    case MultisigActionEnum.ChangeQuorum:
      return Number.isInteger(data.quorum) && data.quorum > 0;
    case MultisigActionEnum.SendTransferExecuteEgld: {
      const transfer = action.actionData as SendTransferExecuteEgld;
      // Call data must be fully inspectable; incomplete or unrecognized
      // actions never receive a Sign or Perform control.
      return (
        transfer.receiver instanceof Address &&
        typeof transfer.amount === 'bigint' &&
        typeof transfer.functionName === 'string' &&
        Array.isArray(transfer.arguments) &&
        (Boolean(transfer.functionName) || transfer.arguments.length === 0)
      );
    }
    case MultisigActionEnum.SendTransferExecuteEsdt:
      return (
        data.receiver instanceof Address &&
        Array.isArray(data.tokens) &&
        data.tokens.length > 0 &&
        data.tokens.every(
          (transfer: unknown) =>
            transfer instanceof TokenTransfer && transfer.amount > 0n
        ) &&
        typeof data.functionName === 'string' &&
        Array.isArray(data.arguments)
      );
    case MultisigActionEnum.SendAsyncCall:
      return (
        data.receiver instanceof Address &&
        typeof data.amount === 'bigint' &&
        typeof data.functionName === 'string' &&
        Array.isArray(data.arguments)
      );
    case MultisigActionEnum.SCDeployFromSource:
      return (
        data.sourceContract instanceof Address &&
        typeof data.amount === 'bigint' &&
        Boolean(data.codeMetadata) &&
        Array.isArray(data.arguments)
      );
    case MultisigActionEnum.SCUpgradeFromSource:
      return (
        data.sourceContract instanceof Address &&
        data.destinationContract instanceof Address &&
        typeof data.amount === 'bigint' &&
        Boolean(data.codeMetadata) &&
        Array.isArray(data.arguments)
      );
    default:
      return false;
  }
};

const validSigners = (board: Board, action: FullMultisigAction) =>
  new Set(
    action.signers
      .map((signer) => signer.toBech32())
      .filter((signer) => board.members.includes(signer))
  );

export const readGroup = (
  board: Board,
  groupId: number
): FullMultisigAction[] => {
  const ids = board.groups?.[groupId];
  if (!ids?.length || groupId <= 0 || new Set(ids).size !== ids.length)
    return [];
  const actions = board.actions.filter((action) => action.groupId === groupId);
  if (
    ids.length !== actions.length ||
    ids.some((id) => !actions.some((action) => action.actionId === id)) ||
    actions.some((action) => !supportedAction(action))
  )
    return [];
  return actions;
};

export const availableBatchActions = (
  board: Board,
  groupId: number,
  userAddress: string
): BatchKind[] => {
  const actions = readGroup(board, groupId);
  if (!actions.length || !canPropose(board, userAddress) || board.quorum <= 0)
    return [];
  const member =
    board.role === UserRoleEnum.BoardMember &&
    board.members.includes(userAddress);
  const signed = actions.map((action) =>
    action.signers.some((signer) => signer.toBech32() === userAddress)
  );
  const counts = actions.map((action) => validSigners(board, action).size);
  const result: BatchKind[] = [];
  if (member && signed.every((value) => !value)) {
    result.push('signBatch');
    if (counts.every((count) => count === board.quorum - 1))
      result.push('signBatchAndPerform');
  }
  if (member && signed.some(Boolean)) result.push('unsignBatch');
  if (actions.every((action) => action.signers.length === 0))
    result.push('discardBatch');
  if (counts.every((count) => count >= board.quorum))
    result.push('performBatch');
  return result;
};

export const availableActions = (
  board: Board,
  action: FullMultisigAction,
  userAddress: string
): ActionKind[] => {
  if (action.groupId !== 0 || !supportedAction(action)) {
    return [];
  }
  const member =
    board.role === UserRoleEnum.BoardMember &&
    board.members.includes(userAddress);
  const proposer =
    board.role === UserRoleEnum.Proposer &&
    board.proposers.includes(userAddress);
  const signed = action.signers.some(
    (signer) => signer.toBech32() === userAddress
  );
  const count = validSigners(board, action).size;
  const result: ActionKind[] = [];
  if (member) {
    if (signed) result.push('unsign');
    else if (board.quorum > 0 && count < board.quorum) {
      result.push('sign');
      if (count === board.quorum - 1) result.push('signAndPerform');
    }
  }
  if ((member || proposer) && action.signers.length === 0 && board.quorum > 0)
    result.push('discard');
  if ((member || proposer) && board.quorum > 0 && count >= board.quorum)
    result.push('perform');
  return result;
};

export const canPropose = (board: Board, userAddress: string) =>
  (board.role === UserRoleEnum.BoardMember &&
    board.members.includes(userAddress)) ||
  (board.role === UserRoleEnum.Proposer &&
    board.proposers.includes(userAddress));

const parseTarget = (target: string, hrp: string) => {
  const address = Address.newFromBech32(target.trim());
  if (address.getHrp() !== hrp || address.equals(Address.Zero())) {
    throw new Error('Invalid target address');
  }
  return address;
};

const parsePositive = (value: string) => {
  if (!/^[0-9]+$/.test(value) || BigInt(value) <= 0n) {
    throw new Error('A positive whole number is required.');
  }
  return BigInt(value);
};

export const validateOperation = (
  board: Board,
  userAddress: string,
  hrp: string,
  operation: Operation
) => {
  if ('groupId' in operation) {
    if (
      !availableBatchActions(board, operation.groupId, userAddress).includes(
        operation.kind
      )
    )
      throw new Error(
        'This batch operation is not available for your account.'
      );
    return;
  }
  if ('actionId' in operation) {
    const action = board.actions.find(
      (item) => item.actionId === operation.actionId
    );
    if (
      !action ||
      !availableActions(board, action, userAddress).includes(operation.kind)
    ) {
      throw new Error('This action is not available for your account.');
    }
    return;
  }
  if (isAssetOperation(operation)) {
    if (operation.kind !== 'tokenDeposit' && !canPropose(board, userAddress))
      throw new Error('Only board members and proposers can create proposals.');
    validateAssetOperation(operation, hrp);
    return;
  }
  if (operation.kind === 'deposit') {
    parsePositive(operation.value);
    return;
  }
  if (!canPropose(board, userAddress)) {
    throw new Error('Only board members and proposers can create proposals.');
  }
  if (operation.kind === 'changeQuorum') {
    const quorum = parsePositive(operation.value);
    if (quorum > BigInt(board.members.length) || quorum > 0xffffffffn) {
      throw new Error('Quorum must not exceed the number of board members.');
    }
    return;
  }
  const target = parseTarget(operation.target, hrp).toBech32();
  if (operation.kind === 'transfer') {
    parsePositive(operation.value);
  } else if (
    operation.kind === 'addMember' ||
    operation.kind === 'addProposer'
  ) {
    if (board.members.includes(target) || board.proposers.includes(target)) {
      throw new Error('Address already exists in current board.');
    }
  } else if (operation.kind === 'removeUser') {
    if (!board.members.includes(target) && !board.proposers.includes(target)) {
      throw new Error('The target is not a board member or proposer.');
    }
    if (
      board.members.includes(target) &&
      board.members.length <= board.quorum
    ) {
      throw new Error('Lower the quorum before removing a board member.');
    }
  }
};

const boardFingerprint = (board: Board) =>
  serializeReview([
    board.multisigAddress,
    board.quorum,
    board.members,
    board.proposers,
    board.role,
    board.actions,
    board.groups
  ]);

export const prepareOperation = async ({
  board,
  operation,
  apiAddress,
  chainId,
  userAddress,
  hrp
}: {
  board: Board;
  operation: Operation;
  apiAddress: string;
  chainId: string;
  userAddress: string;
  hrp: string;
}) => {
  const latest = await readBoard({
    apiAddress,
    chainId,
    multisigAddress: board.multisigAddress,
    userAddress
  });
  // Require a new review if on-chain governance or the reviewed action changed.
  if (boardFingerprint(latest) !== boardFingerprint(board)) {
    throw new Error('The board has changed. Reload it and review again.');
  }
  validateOperation(latest, userAddress, hrp, operation);

  const sender = Address.newFromBech32(userAddress);
  const multisigContract = Address.newFromBech32(board.multisigAddress);
  const estimator = new GasLimitEstimator({
    networkProvider: new ApiNetworkProvider(apiAddress)
  });
  const config = new TransactionsFactoryConfig({ chainID: chainId });
  const gasLimitEstimator = {
    estimateGasLimit: async (
      options: Parameters<GasLimitEstimator['estimateGasLimit']>[0]
    ) => {
      const limit = await estimator.estimateGasLimit(options);
      if (limit <= 0n)
        throw new Error('The network did not return a valid gas estimate.');
      return limit;
    }
  };
  const factory = new MultisigTransactionsFactory({
    config,
    abi: multisigAbi,
    gasLimitEstimator
  });
  if (isAssetOperation(operation)) {
    return prepareAssetOperation({
      operation,
      sender,
      contract: multisigContract,
      apiAddress,
      factory: new SmartContractTransactionsFactory({
        config,
        abi: multisigAbi,
        gasLimitEstimator
      })
    });
  }
  if (
    [
      'perform',
      'signAndPerform',
      'performBatch',
      'signBatchAndPerform'
    ].includes(operation.kind)
  ) {
    const actions =
      'groupId' in operation
        ? readGroup(latest, operation.groupId)
        : 'actionId' in operation
        ? latest.actions.filter(
            (action) => action.actionId === operation.actionId
          )
        : [];
    const payments = aggregateTokenPayments(
      actions.flatMap((action) =>
        action.actionData.type === MultisigActionEnum.SendTransferExecuteEsdt
          ? (action.actionData as SendTransferExecuteEsdt).tokens
          : []
      )
    );
    await checkTokenPayments(apiAddress, multisigContract.toBech32(), payments);
  }
  if ('groupId' in operation) {
    const options = { multisigContract, groupId: operation.groupId };
    switch (operation.kind) {
      case 'signBatch':
        return factory.createTransactionForSignBatch(sender, options);
      case 'unsignBatch':
        return factory.createTransactionForUnsignBatch(sender, options);
      case 'signBatchAndPerform':
        return factory.createTransactionForSignBatchAndPerform(sender, options);
      case 'performBatch':
        return factory.createTransactionForPerformBatch(sender, options);
      case 'discardBatch':
        return factory.createTransactionForDiscardBatch(sender, {
          multisigContract,
          actionIds: readGroup(latest, operation.groupId).map(
            (action) => action.actionId
          )
        });
    }
  }
  if ('actionId' in operation) {
    const options = { multisigContract, actionId: operation.actionId };
    switch (operation.kind) {
      case 'sign':
        return factory.createTransactionForSignAction(sender, options);
      case 'unsign':
        return factory.createTransactionForUnsign(sender, options);
      case 'perform':
        return factory.createTransactionForPerformAction(sender, options);
      case 'signAndPerform':
        return factory.createTransactionForSignAndPerform(sender, options);
      case 'discard':
        return factory.createTransactionForDiscardAction(sender, options);
    }
  }
  switch (operation.kind) {
    case 'deposit':
      return factory.createTransactionForDeposit(sender, {
        multisigContract,
        nativeTokenAmount: parsePositive(operation.value),
        tokenTransfers: []
      });
    case 'changeQuorum':
      return factory.createTransactionForProposeChangeQuorum(sender, {
        multisigContract,
        newQuorum: Number(operation.value)
      });
    case 'addMember':
      return factory.createTransactionForProposeAddBoardMember(sender, {
        multisigContract,
        boardMember: parseTarget(operation.target, hrp)
      });
    case 'addProposer':
      return factory.createTransactionForProposeAddProposer(sender, {
        multisigContract,
        proposer: parseTarget(operation.target, hrp)
      });
    case 'removeUser':
      return factory.createTransactionForProposeRemoveUser(sender, {
        multisigContract,
        userAddress: parseTarget(operation.target, hrp)
      });
    case 'transfer':
      return factory.createTransactionForProposeTransferExecute(sender, {
        multisigContract,
        to: parseTarget(operation.target, hrp),
        nativeTokenAmount: parsePositive(operation.value)
      });
  }
};
