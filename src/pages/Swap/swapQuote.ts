import type { SwapRouteType } from '@multiversx/sdk-dapp-swap/types';
import { createTransactionFromRaw } from '@multiversx/sdk-dapp-swap/utils/createTransactionFromRaw';
import axios from 'axios';
import {
  Address,
  ApiNetworkProvider,
  IPlainTransactionObject,
  Transaction,
  TransactionComputer
} from 'lib/sdkCore';
import { getDrwaSendState } from 'pages/Send/helpers/getDrwaSendState';
import { DrwaTokenPolicyType } from 'types';

export const NATIVE_SWAP_TOKEN = 'EGLD';
export type SwapRequest = {
  input: string;
  output: string;
  amount: string;
  fixed: 'input' | 'output';
  tolerance: number;
};
export const atomicAmount = (amount: string, decimals: number) => {
  if (
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 30 ||
    !/^\d+(?:\.\d+)?$/.test(amount)
  )
    throw new Error('Enter a valid amount.');
  const [whole, fraction = ''] = amount.split('.');
  if (fraction.length > decimals)
    throw new Error('Amount exceeds token precision.');
  const units = BigInt(whole + fraction.padEnd(decimals, '0'));
  if (units <= 0n) throw new Error('Amount must be positive.');
  return units.toString();
};
export const displayAmount = (amount: string, decimals: number) => {
  if (
    !/^\d+$/.test(amount) ||
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 30
  )
    return 'Unavailable';
  if (!decimals) return BigInt(amount).toString();
  const padded = amount.padStart(decimals + 1, '0');
  const whole = padded.slice(0, -decimals);
  const fraction = padded.slice(-decimals).replace(/0+$/, '');
  return BigInt(whole).toString() + (fraction ? '.' + fraction : '');
};
const integer = (value: string) => /^\d+$/.test(value) && BigInt(value) > 0n;
export const validateQuote = (request: SwapRequest, route: SwapRouteType) => {
  const out = route.smartSwap?.amountOut ?? route.amountOut;
  const minimum = route.smartSwap?.amountOutMin ?? route.amountOutMin;
  if (
    request.input === request.output ||
    request.input !== route.tokenInID ||
    request.output !== route.tokenOutID ||
    route.swapType !== (request.fixed === 'input' ? 0 : 1) ||
    !integer(route.amountIn) ||
    !integer(out) ||
    !integer(minimum) ||
    BigInt(minimum) > BigInt(out) ||
    (request.fixed === 'input'
      ? route.amountIn !== request.amount
      : out !== request.amount)
  )
    throw new Error('The quote does not match your requested swap.');
  return { input: route.amountIn, output: out, minimum };
};
export const prepareSwapTransactions = (
  raw: IPlainTransactionObject[] | undefined,
  sender: string,
  chainId: string
): Transaction[] => {
  if (!raw?.length || raw.length > 20)
    throw new Error(
      'The swap service did not return a complete transaction bundle.'
    );
  const account = Address.newFromBech32(sender);
  const safeGas = (value: number) =>
    /^\d+$/.test(String(value)) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0;
  return raw.map((item) => {
    if (
      (item.sender && item.sender !== sender) ||
      item.chainID !== chainId ||
      item.signature ||
      item.guardianSignature ||
      item.relayerSignature ||
      item.guardian ||
      item.relayer ||
      ![undefined, 0, 1].includes(item.options) ||
      !safeGas(item.gasLimit) ||
      !safeGas(item.gasPrice) ||
      !/^\d+$/.test(item.value)
    )
      throw new Error(
        'Invalid swap transaction sender, network or transaction parameters.'
      );
    const receiver = Address.newFromBech32(item.receiver);
    if (
      receiver.getHrp() !== account.getHrp() ||
      receiver.equals(Address.Zero()) ||
      (!receiver.isSmartContract() && !receiver.equals(account))
    )
      throw new Error('Unexpected swap transaction recipient.');
    // The released SDK handles raw or base64 payloads and current account
    // signing format. Explicit sender prevents an implicit account fallback.
    const transaction = createTransactionFromRaw({
      ...item,
      sender,
      gasLimit: Number(item.gasLimit),
      gasPrice: Number(item.gasPrice),
      version: Number(item.version)
    });
    if (
      !transaction.data.length ||
      transaction.value < 0n ||
      !transaction.sender.equals(account) ||
      transaction.chainID !== chainId
    )
      throw new Error('Invalid swap transaction payload.');
    return transaction;
  });
};
type Asset = {
  identifier: string;
  balance?: string;
  drwa?: DrwaTokenPolicyType;
};
export const checkSwapBalances = async ({
  apiAddress,
  address,
  input,
  output,
  amount,
  transactions
}: {
  apiAddress: string;
  address: string;
  input: string;
  output: string;
  amount: string;
  transactions: Transaction[];
}) => {
  const base = apiAddress.replace(/\/$/, '');
  const accountUrl = base + '/accounts/' + encodeURIComponent(address);
  const [{ data: account }, source, destination, networkConfig] =
    await Promise.all([
      axios.get<{ balance: string }>(accountUrl),
      input === NATIVE_SWAP_TOKEN
        ? Promise.resolve(undefined)
        : axios.get<Asset>(accountUrl + '/tokens/' + encodeURIComponent(input)),
      output === NATIVE_SWAP_TOKEN
        ? Promise.resolve(undefined)
        : axios.get<Asset>(base + '/tokens/' + encodeURIComponent(output)),
      new ApiNetworkProvider(apiAddress).getNetworkConfig()
    ]);
  if (
    !/^\d+$/.test(account.balance) ||
    (source && source.data.identifier !== input) ||
    (destination && destination.data.identifier !== output)
  )
    throw new Error('Could not verify current swap assets.');
  for (const asset of [source?.data, destination?.data]) {
    const state = getDrwaSendState({
      isDrwaToken: Boolean(asset?.drwa?.regulated),
      drwaPolicy: asset?.drwa
    });
    if (state.isBlocked) throw new Error(state.notice);
  }
  if (
    transactions.some(
      (transaction) => transaction.chainID !== networkConfig.chainID
    )
  )
    throw new Error('Swap network configuration has changed.');
  // sdk-core 16.1.0 maps erd_top_up_factor into gasPriceModifier.
  // The actual protocol fee modifier is the separate, explicit network field.
  const modifier = Number(networkConfig.raw.erd_gas_price_modifier);
  if (!Number.isFinite(modifier) || modifier <= 0 || modifier > 1)
    throw new Error('Could not verify the network gas price modifier.');
  networkConfig.gasPriceModifier = modifier;
  const computer = new TransactionComputer();
  const fees = transactions.reduce(
    (sum, transaction) =>
      sum + computer.computeTransactionFee(transaction, networkConfig),
    0n
  );
  const nativeValue = transactions.reduce(
    (sum, transaction) => sum + transaction.value,
    0n
  );
  const nativeCost = fees + nativeValue;
  if (
    BigInt(account.balance) < nativeCost ||
    (input === NATIVE_SWAP_TOKEN
      ? BigInt(account.balance) < BigInt(amount)
      : !/^\d+$/.test(source?.data.balance ?? '') ||
        BigInt(source!.data.balance!) < BigInt(amount))
  )
    throw new Error(
      'Insufficient available balance for the swap and transaction fees.'
    );
  return fees.toString();
};
