// v5 sdk-dapp selectors (zustand StoreType). v4 `reduxStore/selectors/*` no longer exists.
export {
  egldLabelSelector,
  networkSelector
} from '@multiversx/sdk-dapp/out/store/selectors/networkSelectors';
export {
  accountSelector,
  addressSelector
} from '@multiversx/sdk-dapp/out/store/selectors/accountSelectors';
export { customToastsSelector } from '@multiversx/sdk-dapp/out/store/selectors/toastsSelectors';

// TODO(M2.4): v5 has no `signTransactionsCancelMessage` slice field — the v5
// SignTransactionsStateManager owns sign-cancellation UI. Returning null keeps the type
// stable until the Send/Sign flow is rewritten to the v5 manager pattern.
export const signTransactionsCancelMessageSelector =
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  (_state: unknown): string | null => null;
