import {
  BytesValue,
  VariadicValue,
  OptionValue,
  OptionType,
  U64Type,
  U64Value
} from '@multiversx/sdk-core';
import axios from 'axios';
import {
  Address,
  SmartContractTransactionsFactory,
  Token,
  TokenTransfer
} from 'lib/sdkCore';
import { getDrwaSendState } from 'pages/Send/helpers/getDrwaSendState';
import type { DrwaTokenPolicyType } from 'types';

export type TokenRow = { identifier: string; amount: string };
export type AssetProposal = (
  | { kind: 'tokenDeposit' }
  | { kind: 'tokenTransfer' }
) & {
  target: string;
  tokens: TokenRow[];
  functionName?: string;
  functionArguments?: string[];
  executionGas?: string;
};
export type ContractCallProposal = {
  kind: 'contractCall';
  target: string;
  value: string;
  functionName: string;
  functionArguments: string[];
  executionGas: string;
};
export type NativeTransferProposal = {
  kind: 'nativeTransfer';
  target: string;
  value: string;
};
export type BatchItem =
  | AssetProposal
  | ContractCallProposal
  | NativeTransferProposal;
export type AssetOperation =
  | BatchItem
  | { kind: 'assetBatch'; actions: BatchItem[] };
export const isAssetOperation = (operation: {
  kind: string;
}): operation is AssetOperation =>
  [
    'tokenDeposit',
    'tokenTransfer',
    'contractCall',
    'nativeTransfer',
    'assetBatch'
  ].includes(operation.kind);
export type BoardAsset = {
  identifier: string;
  name?: string;
  balance?: string;
  type?: string;
  decimals?: number;
  drwa?: DrwaTokenPolicyType;
};

const positive = (input: string) => {
  if (!/^\d+$/.test(input) || BigInt(input) <= 0n)
    throw new Error('Enter a positive whole number in atomic units.');
  return BigInt(input);
};
const parseAmount = (input: string) => {
  if (!/^\d+$/.test(input))
    throw new Error('Enter a nonnegative native amount.');
  return BigInt(input);
};

export const toTokenTransfers = (rows: TokenRow[]) => {
  if (!rows.length || rows.length > 100)
    throw new Error('Select between 1 and 100 token payments.');
  const seen = new Set<string>();
  return rows.map((row) => {
    const match = /^([A-Z0-9]{3,10}-[0-9a-f]{6})(?:-([0-9a-f]{1,16}))?$/.exec(
      row.identifier.trim()
    );
    if (!match || match[1] === 'EGLD-000000')
      throw new Error('Enter an ESDT, NFT or SFT identifier.');
    const nonce = match[2] ? BigInt('0x' + match[2]) : 0n;
    if (match[2] && nonce === 0n)
      throw new Error('NFT/SFT nonce must be positive.');
    const id = match[1] + '-' + nonce;
    if (seen.has(id))
      throw new Error('Duplicate token payments are not allowed.');
    seen.add(id);
    return new TokenTransfer({
      token: new Token({ identifier: match[1], nonce }),
      amount: positive(row.amount)
    });
  });
};
const callArgs = (name: string, args: string[], required: boolean) => {
  if (!name && !required && args.length === 0) return VariadicValue.fromItems();
  if (
    ['ESDTTransfer', 'ESDTNFTTransfer', 'MultiESDTNFTTransfer'].includes(name)
  )
    throw new Error(
      'Use the reviewed token transfer operation for token payments.'
    );
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name))
    throw new Error('Enter a valid contract endpoint name.');
  if (args.some((arg) => !/^(?:[0-9a-fA-F]{2})*$/.test(arg)))
    throw new Error('Arguments must contain complete hexadecimal bytes.');
  return VariadicValue.fromItems(
    new BytesValue(Buffer.from(name, 'utf8')),
    ...args.map((arg) => new BytesValue(Buffer.from(arg, 'hex')))
  );
};
const optionalGas = (gas?: string) => {
  if (!gas) return undefined;
  const amount = positive(gas);
  if (amount > 600000000n)
    throw new Error('Execution gas exceeds the network transaction limit.');
  return amount;
};
export const validateAssetOperation = (
  operation: AssetOperation,
  hrp: string
) => {
  if (operation.kind === 'assetBatch') {
    if (
      operation.actions.length < 2 ||
      operation.actions.length > 20 ||
      operation.actions.some((item) => item.kind === 'tokenDeposit')
    )
      throw new Error(
        'A batch must contain between 2 and 20 transfer or call proposals.'
      );
    for (const action of operation.actions) validateAssetOperation(action, hrp);
    return;
  }
  if (operation.kind !== 'tokenDeposit') {
    const to = Address.newFromBech32(operation.target.trim());
    if (operation.kind === 'contractCall' && !to.isSmartContract())
      throw new Error('Enter a smart contract address.');
    if (to.equals(Address.Zero()) || to.getHrp() !== hrp)
      throw new Error('Invalid target address');
  }
  if (operation.kind === 'nativeTransfer') {
    positive(operation.value);
  } else if (operation.kind === 'contractCall') {
    parseAmount(operation.value);
    if (!operation.executionGas)
      throw new Error('Enter the execution gas limit.');
    optionalGas(operation.executionGas);
    callArgs(operation.functionName, operation.functionArguments, true);
  } else {
    toTokenTransfers(operation.tokens);
    if (operation.kind === 'tokenTransfer') {
      optionalGas(operation.executionGas);
      callArgs(
        operation.functionName ?? '',
        operation.functionArguments ?? [],
        false
      );
    }
  }
};

const client = axios.create();
export const readBoardAssets = async (apiAddress: string, address: string) => {
  const [account, tokens, nfts] = await Promise.all([
    client.get<{ balance: string }>(apiAddress + '/accounts/' + address),
    client.get<BoardAsset[]>(apiAddress + '/accounts/' + address + '/tokens', {
      params: { size: 5000, includeMetaESDT: true }
    }),
    client.get<BoardAsset[]>(apiAddress + '/accounts/' + address + '/nfts', {
      params: { size: 5000, excludeMetaESDT: true }
    })
  ]);
  return {
    balance: account.data.balance,
    tokens: [...tokens.data, ...nfts.data]
  };
};

export const checkTokenPayments = async (
  apiAddress: string,
  address: string,
  transfers: TokenTransfer[]
) => {
  await Promise.all(
    transfers.map(async (transfer) => {
      const { identifier, nonce } = transfer.token;
      const extended =
        nonce === 0n
          ? identifier
          : identifier +
            '-' +
            nonce
              .toString(16)
              .padStart(
                nonce.toString(16).length + (nonce.toString(16).length % 2),
                '0'
              );
      const category = nonce === 0n ? 'tokens' : 'nfts';
      const { data } = await client.get<BoardAsset>(
        apiAddress + '/accounts/' + address + '/' + category + '/' + extended
      );
      const balance =
        data?.balance ?? (data?.type === 'NonFungibleESDT' ? '1' : '');
      if (
        !data ||
        data.identifier !== extended ||
        !/^\d+$/.test(balance) ||
        BigInt(balance) < transfer.amount
      )
        throw new Error('Token payment exceeds available asset balance.');
      const state = getDrwaSendState({
        isDrwaToken: Boolean(data.drwa?.regulated),
        drwaPolicy: data.drwa
      });
      if (state.isBlocked) throw new Error(state.notice);
    })
  );
};

const paymentValues = (transfers: TokenTransfer[]) =>
  transfers.map((transfer) => ({
    token_identifier: transfer.token.identifier,
    token_nonce: transfer.token.nonce,
    amount: transfer.amount
  }));
const batchVariant = (item: BatchItem) => {
  if (item.kind === 'tokenDeposit')
    throw new Error('Deposits cannot be included in proposal batches.');
  const to = Address.newFromBech32(item.target);
  const gas =
    item.kind === 'nativeTransfer' ? undefined : optionalGas(item.executionGas);
  const opt_gas_limit = new OptionValue(
    new OptionType(new U64Type()),
    gas === undefined ? null : new U64Value(gas)
  );
  const endpoint_name = Buffer.from(
    item.kind === 'nativeTransfer' ? '' : item.functionName ?? '',
    'utf8'
  );
  const args =
    item.kind === 'nativeTransfer'
      ? []
      : (item.functionArguments ?? []).map((arg) => Buffer.from(arg, 'hex'));
  const fields = { to, opt_gas_limit, endpoint_name, arguments: args };
  if (item.kind === 'tokenTransfer')
    return {
      name: 'SendTransferExecuteEsdt',
      fields: {
        0: { ...fields, tokens: paymentValues(toTokenTransfers(item.tokens)) }
      }
    };
  return {
    name:
      item.kind === 'nativeTransfer'
        ? 'SendTransferExecuteEgld'
        : 'SendAsyncCall',
    fields: { 0: { ...fields, egld_amount: parseAmount(item.value) } }
  };
};

export const aggregateTokenPayments = (transfers: TokenTransfer[]) => {
  const payments = new Map<string, TokenTransfer>();
  for (const transfer of transfers) {
    const id = transfer.token.identifier + '-' + transfer.token.nonce;
    const previous = payments.get(id);
    payments.set(
      id,
      new TokenTransfer({
        token: transfer.token,
        amount: (previous?.amount ?? 0n) + transfer.amount
      })
    );
  }
  return [...payments.values()];
};

export const prepareAssetOperation = async ({
  operation,
  sender,
  contract,
  factory,
  apiAddress
}: {
  operation: AssetOperation;
  sender: Address;
  contract: Address;
  factory: SmartContractTransactionsFactory;
  apiAddress: string;
}) => {
  validateAssetOperation(operation, sender.getHrp());
  if (operation.kind === 'assetBatch') {
    const transfers = aggregateTokenPayments(
      operation.actions.flatMap((action) =>
        action.kind === 'tokenTransfer' ? toTokenTransfers(action.tokens) : []
      )
    );
    await checkTokenPayments(apiAddress, contract.toBech32(), transfers);
    return factory.createTransactionForExecute(sender, {
      contract,
      function: 'proposeBatch',
      arguments: operation.actions.map(batchVariant)
    });
  }
  if (operation.kind === 'nativeTransfer')
    return factory.createTransactionForExecute(sender, {
      contract,
      function: 'proposeTransferExecute',
      arguments: [
        Address.newFromBech32(operation.target),
        positive(operation.value),
        undefined,
        VariadicValue.fromItems()
      ]
    });
  if (operation.kind === 'contractCall') {
    return factory.createTransactionForExecute(sender, {
      contract,
      function: 'proposeAsyncCall',
      arguments: [
        Address.newFromBech32(operation.target),
        parseAmount(operation.value),
        optionalGas(operation.executionGas),
        callArgs(operation.functionName, operation.functionArguments, true)
      ]
    });
  }
  const transfers = toTokenTransfers(operation.tokens);
  await checkTokenPayments(
    apiAddress,
    operation.kind === 'tokenDeposit' ? sender.toBech32() : contract.toBech32(),
    transfers
  );
  if (operation.kind === 'tokenDeposit') {
    return factory.createTransactionForExecute(sender, {
      contract,
      function: 'deposit',
      tokenTransfers: transfers,
      arguments: []
    });
  }
  const payments = paymentValues(transfers);
  return factory.createTransactionForExecute(sender, {
    contract,
    function: 'proposeTransferExecuteEsdt',
    arguments: [
      Address.newFromBech32(operation.target),
      payments,
      optionalGas(operation.executionGas),
      callArgs(
        operation.functionName ?? '',
        operation.functionArguments ?? [],
        false
      )
    ]
  });
};
