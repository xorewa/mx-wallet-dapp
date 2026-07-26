// v5 sdk-dapp store surface (zustand, not v4 redux). Minimal — only what the wallet uses.
// v4 `reduxStore/*` (slices/selectors/DappProviderContext) no longer exists.
import { getStore } from '@multiversx/sdk-dapp/out/store/store';

export { getStore };
export { useSelector as useSdkDappSelector } from '@multiversx/sdk-dapp/out/react/store/useSelector';
export {
  explorerAddressSelector,
  apiAddressSelector
} from '@multiversx/sdk-dapp/out/store/selectors/networkSelectors';
export { accountSelector } from '@multiversx/sdk-dapp/out/store/selectors/accountSelectors';

// v5 store exposes `.getState()` on the store api; v4 call sites used `sdkDappStore.getState()`.
export const sdkDappStore = { getState: () => getStore().getState() };
