/**
 * Local replacement for the deleted `@multiversx/sdk-dapp-form` package.
 *
 * sdk-dapp v5 removed sdk-dapp-form entirely. Its functions computed gas
 * limits, ESDT/NFT data fields, prepared transactions and validated sign
 * requests. These reimplementations provide the same surface using the v5
 * Transaction constructor and the standard MultiversX ESDT transfer encodings.
 */
import { Transaction } from '@multiversx/sdk-core/out';
import { Address } from '@multiversx/sdk-core/out/core/address';

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

export const ZERO = '0';

/** Base gas units common to all transactions. */
const BASE_GAS_LIMIT = 50000;
/** Additional gas per data byte. */
const GAS_PER_DATA_BYTE = 1500;
/** Gas for an ESDT/NFT transfer data payload (MultiESDTNFTTransfer). */
const ESDT_TRANSFER_GAS = 350000;
/** Minimum gas for an NFT transfer. */
const NFT_TRANSFER_BASE_GAS = 2500000;

/* -------------------------------------------------------------------------- */
/*  Hex helpers                                                               */
/* -------------------------------------------------------------------------- */

const stringToHex = (value: string): string =>
  Buffer.from(value, 'utf8').toString('hex');

const decimalToHex = (amount: string, decimals: number): string => {
  const [whole, fraction = ''] = amount.split('.');
  const padded = (fraction + '0'.repeat(decimals)).slice(0, decimals);
  const bigIntValue = BigInt(`${whole}${padded}`) || BigInt(0);
  return bigIntValue.toString(16);
};

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface CalculateGasLimitPropsType {
  data?: string;
}

export interface ComputeNftDataFieldPropsType {
  nft: {
    collection?: string;
    identifier?: string;
    nonce?: number | string;
    decimals?: number;
  };
  amount: string;
  receiver: string;
  errors?: boolean;
}

export interface ComputeTokenDataFieldPropsType {
  tokenId: string;
  amount: string;
  decimals: number;
  receiver?: string;
}

export interface PrepareTransactionPropsType {
  amount: string;
  balance: string;
  chainId: string;
  data: string;
  gasLimit: string;
  gasPrice: string;
  nonce: number;
  receiver: string;
  sender: string;
}

export interface ValidateSignTransactionsPropsType {
  extractedTxs: any[];
  address: string;
  egldLabel: string;
  balance: string;
  chainId: string;
  apiConfig?: any;
}

export interface ValidateSignTransactionsReturnType {
  transactions: any[];
  errors: Record<string, string>;
}

/* -------------------------------------------------------------------------- */
/*  Gas limit calculators                                                     */
/* -------------------------------------------------------------------------- */

export const calculateGasLimit = ({
  data
}: CalculateGasLimitPropsType): number => {
  if (!data) {
    return BASE_GAS_LIMIT;
  }
  const dataBytes = Buffer.byteLength(data, 'utf8');
  return BASE_GAS_LIMIT + dataBytes * GAS_PER_DATA_BYTE;
};

export const calculateNftGasLimit = (
  data: string | undefined
): number => {
  if (!data) {
    return NFT_TRANSFER_BASE_GAS;
  }
  const dataBytes = Buffer.byteLength(data, 'utf8');
  return Math.max(NFT_TRANSFER_BASE_GAS, ESDT_TRANSFER_GAS + dataBytes * GAS_PER_DATA_BYTE);
};

/* -------------------------------------------------------------------------- */
/*  Data field builders                                                       */
/* -------------------------------------------------------------------------- */

export const computeNftDataField = ({
  nft,
  amount,
  receiver,
  errors: _errors = false
}: ComputeNftDataFieldPropsType): string => {
  const collection = nft.collection ?? nft.identifier?.split('-').slice(0, 2).join('-') ?? '';
  const nonce = nft.nonce ?? 0;
  const nonceHex = typeof nonce === 'string' ? nonce : nonce.toString(16).padStart(2, '0');
  const decimals = nft.decimals ?? 0;
  const amountHex = decimalToHex(String(amount || '0'), decimals);
  const receiverHex = receiver ? new Address(receiver).toHex() : '';

  // MultiESDTNFTTransfer@receiver@nrTransfers@collection@nonce@amount
  return [
    'MultiESDTNFTTransfer',
    receiverHex,
    '01',
    stringToHex(collection),
    nonceHex,
    amountHex
  ].join('@');
};

export const computeTokenDataField = ({
  tokenId,
  amount,
  decimals,
  receiver
}: ComputeTokenDataFieldPropsType): string => {
  const amountHex = decimalToHex(String(amount || '0'), decimals || 0);

  if (receiver) {
    // ESDTTransfer when receiver is the token receiver (single-scenario)
    return [
      'ESDTTransfer',
      stringToHex(tokenId),
      amountHex
    ].join('@');
  }

  // Fallback: simple ESDTTransfer data field (receiver-bound)
  return [
    'ESDTTransfer',
    stringToHex(tokenId),
    amountHex
  ].join('@');
};

/* -------------------------------------------------------------------------- */
/*  prepareTransaction                                                        */
/* -------------------------------------------------------------------------- */

export const prepareTransaction = ({
  amount,
  chainId,
  data,
  gasLimit,
  gasPrice,
  nonce,
  receiver,
  sender
}: PrepareTransactionPropsType): Transaction => {
  const value = BigInt(Math.floor(Number(amount) || 0));

  const transaction = new Transaction({
    nonce: BigInt(nonce),
    value,
    receiver: new Address(receiver),
    sender: new Address(sender),
    gasPrice: BigInt(Number(gasPrice)),
    gasLimit: BigInt(Number(gasLimit)),
    data: data ? Buffer.from(data, 'utf8') : undefined,
    chainID: chainId
  });

  return transaction;
};

/* -------------------------------------------------------------------------- */
/*  validateSignTransactions                                                  */
/* -------------------------------------------------------------------------- */

export const validateSignTransactions = async ({
  extractedTxs,
  address,
  chainId: _chainId
}: ValidateSignTransactionsPropsType): Promise<ValidateSignTransactionsReturnType> => {
  const errors: Record<string, string> = {};
  const transactions: any[] = [];

  if (!extractedTxs || !Array.isArray(extractedTxs)) {
    return { transactions: [], errors: { general: 'No transactions provided' } };
  }

  for (let i = 0; i < extractedTxs.length; i++) {
    const rawTx = extractedTxs[i];

    if (!rawTx) {
      errors[`tx_${i}`] = `Transaction ${i} is empty`;
      continue;
    }

    // Basic validation: sender must match the logged-in address
    const sender = rawTx.sender ?? rawTx.receiver;
    if (sender && address && sender !== address) {
      errors[`tx_${i}`] = `Transaction ${i} sender does not match logged-in address`;
    }

    transactions.push(rawTx);
  }

  return { transactions, errors };
};
