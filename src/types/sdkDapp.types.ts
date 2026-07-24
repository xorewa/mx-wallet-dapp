/**
 * sdk-dapp v5 type re-exports.
 *
 * v5 renamed `dappProvider.types` → `provider.types` and deleted
 * `toasts.types`, `SendTransactionsPropsType`, `RawTransactionType`,
 * `SignModalPropsType`, `SignedTransactionsType`, `SendBatchTransactionsPropsType`
 * and the v4 `LoginMethodsEnum` / `SignedMessageStatusesEnum` enums. Those
 * that were removed are defined locally below.
 */
export {
  EnvironmentsEnum,
  TransactionTypesEnum
} from '@multiversx/sdk-dapp/out/types/enums.types';

export type { AccountType } from '@multiversx/sdk-dapp/out/types/account.types';
export type { ServerTransactionType } from '@multiversx/sdk-dapp/out/types/serverTransactions.types';
export type {
  SignedTransactionType,
  TransactionsDisplayInfoType,
  TransactionsDataTokensType,
  MultiSignTransactionType
} from '@multiversx/sdk-dapp/out/types/transactions.types';
export type { TokenType, CollectionType } from '@multiversx/sdk-dapp/out/types/tokens.types';
// NFT/ESDT enum types — local definitions (v5 moved these)
export enum NftEnumType {
  SemiFungibleESDT = 'SemiFungibleESDT',
  NonFungibleESDT = 'NonFungibleESDT',
  MetaESDT = 'MetaESDT'
}

export enum EsdtEnumType {
  FungibleESDT = 'FungibleESDT',
  SemiFungibleESDT = 'SemiFungibleESDT',
  NonFungibleESDT = 'NonFungibleESDT',
  MetaESDT = 'MetaESDT'
}
export type { TokenLoginType, OnProviderLoginType } from '@multiversx/sdk-dapp/out/types/login.types';
export type { NetworkType } from '@multiversx/sdk-dapp/out/types/network.types';
export { matchPath } from '@multiversx/sdk-dapp/out/utils/window/matchPath';

// Import for local use in the type aliases below
import type {
  SignedTransactionType,
  TransactionsDisplayInfoType
} from '@multiversx/sdk-dapp/out/types/transactions.types';

/* -------------------------------------------------------------------------- */
/*  Locally-defined enums (deleted in v5)                                     */
/* -------------------------------------------------------------------------- */

/**
 * LoginMethodsEnum was removed in v5. Reconstructed from v4 values used
 * throughout the codebase (extension, walletconnectv2, wallet, extra, none).
 */
export enum LoginMethodsEnum {
  ledger = 'ledger',
  walletconnect = 'walletconnect',
  walletconnectv2 = 'walletconnectv2',
  wallet = 'wallet',
  extra = 'extra',
  extension = 'extension',
  opera = 'opera',
  none = 'none'
}

/**
 * SignedMessageStatusesEnum was removed in v5.
 */
export enum SignedMessageStatusesEnum {
  signed = 'signed',
  cancelled = 'cancelled',
  failed = 'failed',
  pending = 'pending'
}

/* -------------------------------------------------------------------------- */
/*  Locally-defined types (deleted in v5)                                     */
/* -------------------------------------------------------------------------- */

/** Route type — was in out/types/index in v4. */
export interface RouteType {
  path: string;
  title?: string;
  component?: any;
  authenticatedRoute?: boolean;
}

/** WithClassnameType — was in sdk-dapp/UI/types in v4. */
export type WithClassnameType = {
  className?: string;
};

/** IDappProvider — v5 renamed to provider.types but removed this interface. */
export interface IDappProvider {
  init?: () => Promise<boolean>;
  isInitialized?: () => boolean;
  isConnected?: () => boolean;
  login?: (options?: any) => Promise<any>;
  logout?: () => Promise<boolean>;
  getAddress?: () => Promise<string | undefined>;
  getAccount?: () => any;
  setAccount?: (account: any) => void;
  sendTransaction?: (transaction: any) => Promise<any>;
  signTransaction?: (transaction: any) => Promise<any>;
  signTransactions?: (transactions: any[]) => Promise<any[]>;
  signMessage?: (message: any) => Promise<any>;
}

/**
 * Re-export button prop types from the local component stubs, since v5
 * removed the `@multiversx/sdk-dapp/UI` barrel that previously declared them.
 */
export type {
  OperaWalletLoginButtonPropsType,
  LedgerLoginButtonPropsType,
  WalletConnectLoginButtonPropsType,
  WithClassnameType as WithClassnameType2
} from '../components/Externals/sdkDappComponentsStubs';

/** CustomToastType — v5 moved this into the toast slice types. */
export type { CustomToastType } from '@multiversx/sdk-dapp/out/store/slices/toast/toastSlice.types';

/**
 * Types that v5 renamed or removed. These aliases keep the old names alive
 * for backwards compatibility with the rest of the codebase.
 */
export type RawTransactionType = SignedTransactionType;

export type SignedTransactionsType = {
  transactions: SignedTransactionType[];
  error?: string;
  sessionId?: string;
};

export interface SendTransactionsPropsType {
  transactions: any[];
  transactionsDisplayInfo?: TransactionsDisplayInfoType;
  callbackRoute?: string;
  sessionInformation?: any;
}

export interface SendBatchTransactionsPropsType {
  transactions: any[];
  transactionsDisplayInfo?: TransactionsDisplayInfoType;
  callbackRoute?: string;
  sessionInformation?: any;
}

export interface SignModalPropsType {
  onClose?: () => void;
  [key: string]: any;
}
