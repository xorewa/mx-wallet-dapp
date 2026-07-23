// Gas/network constants — in v5 these moved to mvx.constants and network.constants
export {
  GAS_PRICE,
  GAS_LIMIT,
  EXTRA_GAS_LIMIT_GUARDED_TX,
  VERSION
} from '@multiversx/sdk-dapp/out/constants/mvx.constants';

// DECIMALS and DIGITS — defined locally (not in v5 constants)
export const DECIMALS = 18;
export const DIGITS = 4;

// API endpoints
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

// Transaction statuses
// CANCELLED — local definition (v5 renamed/removed)
export const CANCELLED = 'cancelled';
export { TransactionBatchStatusesEnum } from '@multiversx/sdk-dapp/out/types/enums.types';

// Chain IDs — from network.constants
export {
  DEVNET_CHAIN_ID,
  TESTNET_CHAIN_ID,
  MAINNET_CHAIN_ID
} from '@multiversx/sdk-dapp/out/constants/network.constants';
