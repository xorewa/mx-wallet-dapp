import { useDispatch } from 'react-redux';
import { useSetNativeAuthInterceptors } from 'components/AxiosInterceptor/helpers';
import { networks } from 'config';
import { refreshNativeAuthTokenLogin, Message } from 'lib';
import { changeNetwork } from 'redux/slices';

/**
 * Refreshes the nativeAuth token against a target network and switches to it. Uses
 * the v5 `refreshNativeAuthTokenLogin` util (v4's `useLoginService` hook was removed;
 * v5 exposes the same logic as a direct function). This is the multi-network
 * switcher — out of scope for the single-network devnet gate but kept compiling.
 */
export const useRefreshNativeAuthTokenForNetwork = () => {
  const dispatch = useDispatch();
  const { setNativeAuthTokenInterceptors } = useSetNativeAuthInterceptors();

  return async ({
    networkId,
    origin,
    preventPageReload,
    signMessageCallback
  }: {
    networkId: string;
    origin: string;
    preventPageReload?: boolean;
    signMessageCallback: (
      messageToSign: Message,
      options: Record<string, unknown>
    ) => Promise<Message>;
  }) => {
    const foundNetwork = networks.find(({ id }) => id === networkId);

    if (!foundNetwork) {
      return;
    }

    try {
      const nativeAuthToken = await refreshNativeAuthTokenLogin({
        signMessageCallback,
        nativeAuthClientConfig: {
          origin,
          apiAddress: foundNetwork?.apiAddress,
          expirySeconds: 86400
        }
      });

      setNativeAuthTokenInterceptors(nativeAuthToken ?? undefined);
    } catch (error) {
      console.error('Could not refresh nativeAuth token', error);
    }

    dispatch(changeNetwork(foundNetwork));

    if (!preventPageReload) {
      setTimeout(() => {
        window.location.reload();
      });
    }
  };
};
