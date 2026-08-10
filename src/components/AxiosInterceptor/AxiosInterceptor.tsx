import { PropsWithChildren, useEffect } from 'react';
import { useGetAccount } from 'lib/sdkDapp';
import { GuardianProviderFactory } from 'lib/sdkGuardiansProvider';
import {
  handleError,
  useSetNativeAuthInterceptors,
  useSetResponseInterceptors
} from './helpers';

export const AxiosInterceptor = ({ children }: PropsWithChildren) => {
  const { setNativeAuthTokenInterceptors, nativeAuthToken } =
    useSetNativeAuthInterceptors();
  const { address } = useGetAccount();
  const isLoggedIn = Boolean(address);
  const { setResponseInterceptors, axiosErrorUrl } =
    useSetResponseInterceptors();

  useEffect(() => {
    handleError(axiosErrorUrl);
  }, [axiosErrorUrl]);

  useEffect(() => {
    if (nativeAuthToken) {
      setNativeAuthTokenInterceptors(nativeAuthToken);
      setResponseInterceptors();

      // The guardian SDK's ApiFetcher owns a separate axios instance
      // (apiFetcher.js does its own axios.create()), so it never sees the
      // interceptor registered above -- that one only patches the default
      // axios singleton. /guardian/register and /guardian/verify-code both
      // require NativeAuth (api.toml Auth = true), so without this they
      // 401. setRequestTransformer is the SDK's own hook for this.
      GuardianProviderFactory.setRequestTransformer((config) => ({
        ...config,
        headers: {
          ...config.headers,
          Authorization: `Bearer ${nativeAuthToken}`
        }
      }));
    }
  }, [nativeAuthToken, isLoggedIn]);

  return <>{children}</>;
};
