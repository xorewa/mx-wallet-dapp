// v5 sdk-dapp type surface (NewArc fork). Re-pointed from removed v4 paths per the
// official sdk-dapp@5 migration guide. v4 types with no v5 equivalent are either
// re-mapped below or defined locally and marked TODO(M2.3/M2.4) for the page rewrite.
export {
  EnvironmentsEnum,
  TransactionTypesEnum
} from '@multiversx/sdk-dapp/out/types/enums.types';
export { ProviderTypeEnum } from '@multiversx/sdk-dapp/out/providers/types/providerFactory.types';
export type { IProvider } from '@multiversx/sdk-dapp/out/providers/types/providerFactory.types';
export type { AccountType } from '@multiversx/sdk-dapp/out/types/account.types';
export { matchPath } from '@multiversx/sdk-dapp/out/utils/window/matchPath';
export type { ServerTransactionType } from '@multiversx/sdk-dapp/out/types/serverTransactions.types';
export type {
  SignedTransactionType,
  TransactionsDisplayInfoType,
  MultiSignTransactionType,
  TransactionsDataTokensType
} from '@multiversx/sdk-dapp/out/types/transactions.types';
export type {
  TokenLoginType,
  OnProviderLoginType
} from '@multiversx/sdk-dapp/out/types/login.types';
export type {
  TokenType,
  CollectionType
} from '@multiversx/sdk-dapp/out/types/tokens.types';
export {
  NftEnumType,
  EsdtEnumType
} from '@multiversx/sdk-dapp/out/types/tokens.types';
export type { CustomToastType } from '@multiversx/sdk-dapp/out/store/slices/toast/toastSlice.types';

// --- v4 types removed in v5, still referenced by page call sites (rewritten in M2.3/M2.4) ---
// RouteType: v4 AuthenticatedRoutesWrapper route shape; the wallet's own routes.tsx uses it.
// TODO(M2.4): replace with the wallet's local RouteWithTitleType once pages are v5-native.
export interface RouteType {
  path: string;
  component: any;
  authenticatedRoute?: boolean;
}
// WithClassnameType: v4 UI helper. TODO(M2.6): inline `{ className?: string }` at call sites.
export interface WithClassnameType {
  className?: string;
}

// LoginMethodsEnum: v4 login-method names still used across hook/sign call sites. v5 has
// no such enum; the wallet-domain names map onto v5 `ProviderTypeEnum` values. A const
// object (not enum) because several v4 names collapse to the same v5 provider value.
//   extension    -> browser extension (DeFi wallet)
//   wallet/extra/opera -> web wallet (cross-window popup; v5 has no separate opera)
//   walletconnectv2 -> xPortal
//   ledger       -> Ledger
//   none         -> not logged in
export const LoginMethodsEnum = {
  extension: 'extension',
  wallet: 'crossWindow',
  extra: 'crossWindow',
  opera: 'crossWindow',
  walletconnectv2: 'walletConnect',
  ledger: 'ledger',
  none: ''
} as const;
export type LoginMethodsEnumType =
  (typeof LoginMethodsEnum)[keyof typeof LoginMethodsEnum];
