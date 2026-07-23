/**
 * sdk-dapp v5 store wrapper.
 *
 * v5 replaced the redux store with a zustand vanilla store. The store
 * instance is obtained via `getStore()` instead of a direct `store` export.
 * `useDispatch` was removed entirely; `useSelector` moved to
 * `react/store/useSelector`.
 *
 * Slices moved into subdirectories (e.g. `loginInfoSlice` →
 * `loginInfo/loginInfoSlice`) and `commonActions` was renamed to
 * `sharedActions`.
 */
import { getStore } from '@multiversx/sdk-dapp/out/store/store';
import { useSelector } from '@multiversx/sdk-dapp/out/react/store/useSelector';

// v5 uses getStore() to obtain the store instance lazily (after initStore).
export const sdkDappStore = getStore();

// v5 renamed DappProviderContext; useSelector lives in react/store/useSelector.
export { useSelector as useSdkDappSelector };

// v5 removed useDispatch (zustand has no dispatch). Provide a no-op stub.
export const useDappDispatch = () => (_action: any) => {};

// Slices moved into subdirectories in v5.
export { setLedgerLogin } from '@multiversx/sdk-dapp/out/store/actions/loginInfo/loginInfoActions';
export { setWalletConnectLogin } from '@multiversx/sdk-dapp/out/store/actions/loginInfo/loginInfoActions';

// commonActions was renamed to sharedActions in v5.
export { loginAction } from '@multiversx/sdk-dapp/out/store/actions/sharedActions/sharedActions';
export { logoutAction as sdkDappLogoutAction } from '@multiversx/sdk-dapp/out/store/actions/sharedActions/sharedActions';

// Account actions
export {
  setAccount as sdkDappSetAccount,
} from '@multiversx/sdk-dapp/out/store/actions/account/accountActions';

// setAddress was removed; use setAccount with partial account instead.
export const sdkDappSetAddress = (address: string) => {
  try {
    const { setAccount } = require(
      '@multiversx/sdk-dapp/out/store/actions/account/accountActions'
    );
    setAccount({ address });
  } catch {
    /* no-op */
  }
};

// Network selectors + initializeNetworkConfig
export { explorerAddressSelector } from '@multiversx/sdk-dapp/out/store/selectors/networkSelectors';
export { apiAddressSelector } from '@multiversx/sdk-dapp/out/store/selectors/networkSelectors';
export { initializeNetworkConfig } from '@multiversx/sdk-dapp/out/store/actions/network/networkActions';
