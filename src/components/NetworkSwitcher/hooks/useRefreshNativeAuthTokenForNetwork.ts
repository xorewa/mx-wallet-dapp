import { useDispatch } from 'react-redux';
import { useSetNativeAuthInterceptors } from 'components/AxiosInterceptor/helpers';
import { networks } from 'config';
import { Message } from 'lib/sdkCore';
import {
  setNativeAuthConfig,
  refreshNativeAuthTokenLogin,
  getDefaultNativeAuthConfig,
  useGetLoginInfo
} from 'lib/sdkDapp';
import { initializeNetwork } from 'lib/sdkDapp/sdkDapp.actions';
import { changeNetwork } from 'redux/slices';

export const useRefreshNativeAuthTokenForNetwork = () => {
  const dispatch = useDispatch();
  const { setNativeAuthTokenInterceptors } = useSetNativeAuthInterceptors();
  const { isLoggedIn } = useGetLoginInfo();

  return async ({
    apiAddress,
    networkId,
    signMessageCallback
  }: {
    networkId: string;
    apiAddress: string;
    signMessageCallback: (messageToSign: Message) => Promise<Message>;
  }) => {
    const foundNetwork = networks.find(({ id }) => id === networkId);

    if (!foundNetwork) {
      return;
    }

    // Single sdk-dapp network init for the switch. This is the ONLY
    // initializeNetwork call in the flow (previously NetworkSwitcher also called
    // it, causing a duplicate fetch + a race window). It re-points the sdk-dapp
    // store at the new chain (apiAddress, chainId, egldLabel) so all flows
    // (Issue/Send/Sign/Dashboard) target the new network. NOTE: initializeNetwork
    // resolves even if the network is unreachable (it falls back to merged
    // config), so it is not a reachability gate — it is the store re-point.
    try {
      await initializeNetwork({
        customNetworkConfig: {
          ...foundNetwork,
          walletAddress: foundNetwork.walletAddress
        }
      });
    } catch (error) {
      console.error('Could not initialize sdk-dapp network', error);
    }

    // Only after the sdk-dapp store is re-pointed do we switch wallet redux, so
    // getBaseURL()-driven endpoints (tokens/nfts/transactions/faucet) and the
    // sdk-dapp-driven balance/explorer never disagree about the active chain.
    // Previously redux switched FIRST, leaving sdk-dapp on the old chain while
    // redux pointed at the new one (the "ldevnet shows devnet balance" bug).
    dispatch(changeNetwork(foundNetwork));

    try {
      const nativeAuthConfig = getDefaultNativeAuthConfig({ apiAddress });
      setNativeAuthConfig(nativeAuthConfig);

      if (isLoggedIn) {
        const nativeAuthToken = await refreshNativeAuthTokenLogin({
          signMessageCallback: signMessageCallback,
          nativeAuthClientConfig: {
            apiAddress
          }
        });

        setNativeAuthTokenInterceptors(nativeAuthToken);
      }
    } catch (error) {
      console.error('Could not refresh nativeAuth token', error);
    }
  };
};
