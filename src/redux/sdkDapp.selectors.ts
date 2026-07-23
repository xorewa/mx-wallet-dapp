/**
 * sdk-dapp v5 selectors wrapper.
 *
 * v5 renamed several selectors. The v4 `transactionsToSignSelector` /
 * `signTransactionsCancelMessageSelector` concepts no longer exist as
 * dedicated selectors in v5 (the store shape changed from redux to zustand
 * with a sessions map). The available transaction selectors are
 * `transactionsSliceSelector`, `pendingTransactionsSelector`, etc.
 *
 * For backwards compatibility we provide stubs for the deleted selectors.
 */
export { customToastsSelector } from '@multiversx/sdk-dapp/out/store/selectors/toastsSelectors';
export { addressSelector } from '@multiversx/sdk-dapp/out/store/selectors/accountSelectors';
export { accountSelector } from '@multiversx/sdk-dapp/out/store/selectors/accountSelectors';
export {
  egldLabelSelector,
  networkSelector
} from '@multiversx/sdk-dapp/out/store/selectors/networkSelectors';
export { transactionsSliceSelector } from '@multiversx/sdk-dapp/out/store/selectors/transactionsSelector';
export { pendingTransactionsSelector } from '@multiversx/sdk-dapp/out/store/selectors/transactionsSelector';

/* -------------------------------------------------------------------------- */
/*  Deleted selectors — provided as local stubs                               */
/* -------------------------------------------------------------------------- */

import type { StoreType } from '@multiversx/sdk-dapp/out/store/store.types';

/**
 * transactionsToSignSelector was removed in v5. The v5 store tracks
 * transactions as sessions; this stub returns the first pending session's
 * data to keep callers compiling.
 */
export const transactionsToSignSelector = (state: StoreType) => {
  const sessions = state?.transactions;
  if (!sessions || typeof sessions !== 'object') {
    return null;
  }
  const values = Object.values(sessions);
  const pending = values.find(
    (session: any) => session?.status === 'sent' || session?.status === 'pending'
  );
  return pending ?? null;
};

/**
 * signTransactionsCancelMessageSelector was removed in v5.
 */
export const signTransactionsCancelMessageSelector = (_state: StoreType): string =>
  '';
