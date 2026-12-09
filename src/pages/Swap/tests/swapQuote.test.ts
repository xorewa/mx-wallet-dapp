import { NetworkConfig, Transaction } from '@multiversx/sdk-core';
import type { SwapRouteType } from '@multiversx/sdk-dapp-swap/types';
import axios from 'axios';
import {
  Address,
  ApiNetworkProvider,
  IPlainTransactionObject
} from 'lib/sdkCore';
import {
  atomicAmount,
  checkSwapBalances,
  displayAmount,
  prepareSwapTransactions,
  validateQuote
} from '../swapQuote';

jest.mock('@multiversx/sdk-dapp-swap/utils/createTransactionFromRaw', () =>
  jest.requireActual(
    '@multiversx/sdk-dapp-swap/__commonjs/utils/createTransactionFromRaw'
  )
);
const sender = Address.newFromHex('01'.repeat(32)).toBech32();
const receiver = Address.newFromHex(
  '00000000000000000500' + '02'.repeat(22)
).toBech32();
const raw: IPlainTransactionObject = {
  sender,
  receiver,
  chainID: 'D',
  nonce: 0,
  value: '1000000000000000000',
  gasLimit: 5000000,
  gasPrice: 1000000000,
  version: 1,
  data: Buffer.from('wrapEgld').toString('base64')
};
const request = {
  input: 'EGLD',
  output: 'WEGLD-abcdef',
  amount: raw.value,
  fixed: 'input' as const,
  tolerance: 1
};
const route = {
  tokenInID: request.input,
  tokenOutID: request.output,
  swapType: 0,
  amountIn: request.amount,
  amountOut: request.amount,
  amountOutMin: request.amount,
  transactions: [raw],
  smartSwap: null
} as unknown as SwapRouteType;
afterEach(() => jest.restoreAllMocks());
it('preserves exact arbitrary precision token units and validates quoting directions', () => {
  expect(atomicAmount('9007199254740993.01', 2)).toBe('900719925474099301');
  expect(displayAmount('900719925474099301', 2)).toBe('9007199254740993.01');
  expect(displayAmount('00010', 0)).toBe('10');
  expect(displayAmount('1000', 2)).toBe('10');
  expect(displayAmount('bad', 2)).toBe('Unavailable');
  for (const [value, decimals] of [
    ['0', 2],
    ['1e3', 2],
    ['1.001', 2],
    ['1', -1],
    ['1', 31]
  ] as const)
    expect(() => atomicAmount(value, decimals)).toThrow();
  expect(validateQuote(request, route)).toEqual({
    input: request.amount,
    output: request.amount,
    minimum: request.amount
  });
  expect(
    validateQuote({ ...request, fixed: 'output' }, { ...route, swapType: 1 })
      .output
  ).toBe(request.amount);
  expect(() =>
    validateQuote(request, { ...route, tokenOutID: 'OTHER-abcdef' })
  ).toThrow('does not match');
  expect(() =>
    validateQuote(request, { ...route, amountOutMin: '99999999999999999999' })
  ).toThrow();
  expect(() => validateQuote(request, { ...route, amountIn: '0' })).toThrow();
  expect(() =>
    validateQuote(
      { ...request, fixed: 'output' },
      { ...route, swapType: 1, amountOut: '1', amountOutMin: '1' }
    )
  ).toThrow();
});
it('uses the released SDK to create immutable, unsigned review transactions and rejects mismatched parameters', () => {
  const [transaction] = prepareSwapTransactions([raw], sender, 'D');
  expect(transaction).toBeInstanceOf(Transaction);
  expect(transaction.sender.toBech32()).toBe(sender);
  expect(transaction.receiver.toBech32()).toBe(receiver);
  expect(transaction.value).toBe(BigInt(raw.value));
  expect(Buffer.from(transaction.data).toString()).toBe('wrapEgld');
  expect(transaction.signature.length).toBe(0);
  for (const item of [
    { ...raw, sender: receiver },
    { ...raw, chainID: '1' },
    { ...raw, signature: 'bad' },
    { ...raw, guardian: receiver },
    { ...raw, options: 2 },
    { ...raw, gasLimit: 0 },
    { ...raw, gasPrice: -1 },
    { ...raw, value: '-1' },
    { ...raw, data: '' },
    { ...raw, receiver: Address.Zero().toBech32() },
    { ...raw, receiver: Address.newFromHex('04'.repeat(32)).toBech32() }
  ])
    expect(() => prepareSwapTransactions([item], sender, 'D')).toThrow();
  expect(() => prepareSwapTransactions(undefined, sender, 'D')).toThrow(
    'complete transaction bundle'
  );
  expect(
    prepareSwapTransactions(
      [{ ...raw, sender: '' }],
      sender,
      'D'
    )[0].sender.toBech32()
  ).toBe(sender);
});
it('checks fresh balances, actual network fee configuration and DRWA policy before signing', async () => {
  const config = new NetworkConfig();
  config.chainID = 'D';
  config.raw = { erd_gas_price_modifier: '0.01' };
  config.minGasLimit = 50000n;
  config.gasPerDataByte = 1500n;
  config.minGasPrice = 1000000000n;
  config.gasPriceModifier = 0.01;
  jest
    .spyOn(ApiNetworkProvider.prototype, 'getNetworkConfig')
    .mockResolvedValue(config);
  const get = jest
    .spyOn(axios, 'get')
    .mockImplementation(async (url: string) => {
      if (url.includes('/tokens/'))
        return {
          data: { identifier: 'WEGLD-abcdef', balance: '10000000000000000000' }
        };
      return { data: { balance: '10000000000000000000' } };
    });
  const transactions = prepareSwapTransactions([raw], sender, 'D');
  const args = {
    apiAddress: 'http://localhost:3000',
    address: sender,
    input: request.input,
    output: request.output,
    amount: request.amount,
    transactions
  };
  const fees = await checkSwapBalances(args);
  expect(BigInt(fees)).toBeGreaterThan(0n);
  await expect(
    checkSwapBalances({ ...args, input: 'WEGLD-abcdef', output: 'EGLD' })
  ).resolves.toBe(fees);
  get.mockResolvedValueOnce({ data: { balance: '1' } });
  await expect(checkSwapBalances(args)).rejects.toThrow('Insufficient');
  get
    .mockResolvedValueOnce({ data: { balance: '10000000000000000000' } })
    .mockResolvedValueOnce({
      data: {
        identifier: 'WEGLD-abcdef',
        drwa: { regulated: true, globalPause: true }
      }
    });
  await expect(checkSwapBalances(args)).rejects.toThrow('globally paused');
  get
    .mockResolvedValueOnce({ data: { balance: '10000000000000000000' } })
    .mockResolvedValueOnce({ data: { identifier: 'OTHER-abcdef' } });
  await expect(checkSwapBalances(args)).rejects.toThrow(
    'verify current swap assets'
  );
  config.chainID = '1';
  await expect(checkSwapBalances(args)).rejects.toThrow(
    'network configuration'
  );
});
