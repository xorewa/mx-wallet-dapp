import axios from 'axios';
import { useSelector } from 'react-redux';
import { useGetLoginInfo } from 'lib/sdkDapp';
import { IS_TEST } from 'localConstants';
import { accountSelector } from 'redux/selectors';
import { getExtrasApi, retry } from 'utils';

let nativeAuthToken: string | undefined;
let requestInterceptorId = -1;

export const useSetNativeAuthInterceptors = () => {
  const { tokenLogin } = useGetLoginInfo();
  const { externalNativeAuthToken } = useSelector(accountSelector);
  nativeAuthToken = externalNativeAuthToken || tokenLogin?.nativeAuthToken;

  /**
   * `isLoggedIn` gets set before token arrives, so this polling makes
   * `axios` wait until token arrives
   */
  const getToken = async (): Promise<string> => {
    const pollForToken = () =>
      new Promise(function (resolve, reject) {
        if (nativeAuthToken) {
          resolve(nativeAuthToken);
        }

        return IS_TEST
          ? resolve('Auth token not found')
          : reject('Auth token not found');
      });

    return retry({
      fn: pollForToken,
      retries: 3,
      error: 'Auth token not found'
    });
  };

  const setNativeAuthTokenInterceptors = (
    newToken: string | null,
    onRequest?: () => void
  ) => {
    axios.interceptors.request.eject(requestInterceptorId);
    requestInterceptorId = axios.interceptors.request.use(
      async (config) => {
        onRequest?.();

        // Prefer a freshly-provided token (e.g. re-minted right before the call
        // after a network switch). Only fall back to the render-time module
        // token via getToken() when no fresh token was supplied. Previously the
        // allowed-URL branch always overwrote bearerToken with the stale module
        // token, discarding a fresh one and causing faucet 403s.
        let bearerToken = newToken;
        // Attach nativeAuth to the configured extras-api (whatever its host — including a
        // local mx-lite-extras-service) plus the known MultiversX hosts. The hardcoded host
        // list never matched a localhost extrasApi, so the faucet call went unauthenticated
        // and the service's JwtOrNativeAuthGuard returned 403.
        const extrasApi = getExtrasApi();
        const hasAllowedURLs =
          (extrasApi !== '' && config.baseURL?.includes(extrasApi)) ||
          config.baseURL?.includes('extras-api.multiversx.com') ||
          config.baseURL?.includes('api.xportal.com') ||
          config.baseURL?.includes('tools.multiversx.com');

        if (hasAllowedURLs && !bearerToken) {
          try {
            bearerToken = await getToken();
          } catch (error) {
            console.log(error);
          }
        }

        if (!bearerToken) {
          return config;
        }

        config.headers.set('Authorization', `Bearer ${bearerToken}`);

        return config;
      },
      (error) => {
        Promise.reject(error);
      }
    );
  };

  return { nativeAuthToken, setNativeAuthTokenInterceptors };
};
