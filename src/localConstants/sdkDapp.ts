export {
  DECIMALS,
  DIGITS
} from '@multiversx/sdk-dapp-utils/out/constants/dappConstants';
export {
  GAS_PRICE,
  GAS_LIMIT,
  EXTRA_GAS_LIMIT_GUARDED_TX,
  VERSION
} from '@multiversx/sdk-dapp/out/constants/mvx.constants';
export {
  ACCOUNTS_ENDPOINT,
  ADDRESS_ENDPOINT,
  TRANSACTIONS_ENDPOINT,
  NETWORK_CONFIG_ENDPOINT,
  TOKENS_ENDPOINT,
  NFTS_ENDPOINT,
  ROLES_ENDPOINT,
  COLLECTIONS_ENDPOINT
} from '@multiversx/sdk-dapp/out/apiCalls/endpoints';
export { TransactionBatchStatusesEnum } from '@multiversx/sdk-dapp/out/types/enums.types';
export {
  DEVNET_CHAIN_ID,
  TESTNET_CHAIN_ID,
  MAINNET_CHAIN_ID
} from '@multiversx/sdk-dapp/out/constants/network.constants';

// v4 `constants/errorsMessages` CANCELLED string was removed in v5; the value is 'cancelled'.
// TODO(M2.4): align with the v5 sign-cancellation surface when Sign/SignMessage is rewritten.
export const CANCELLED = 'cancelled';
