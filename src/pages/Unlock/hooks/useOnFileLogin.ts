import { ProviderFactory } from '@multiversx/sdk-dapp/out/providers/ProviderFactory';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  FILE_LOGIN_PROVIDER_TYPE,
  stageFileLoginPrivateKey
} from 'helpers/app/fileLoginProvider';
import { useRedirectPathname } from 'hooks';
import { useGetAccountInfo } from 'lib';
import { hookSelector } from 'redux/selectors';

interface UseOnLoginType {
  address: string;
  loginToken?: string;
  privateKey: string;
}

/**
 * v5 file (keystore/PEM) login (M2.3). The v4 flow manually signed the loginToken and
 * set `setTokenLogin`/`loginWithExternalProvider`; in v5 the framework does all of that.
 * We stage the file's private key, create the custom `fileLogin` provider via
 * `ProviderFactory`, and call `provider.login()` — `DappProvider.login` →
 * `loginWithNativeToken` fetches the nativeAuth token, calls the provider's `login({token})`
 * (which signs `${address}${token}{}` with the private key), then persists the session.
 */
export const useOnFileLogin = () => {
  const { loginToken } = useSelector(hookSelector);
  const { address: loggedInAddress } = useGetAccountInfo();
  const navigate = useNavigate();
  const { getRedirectPathname } = useRedirectPathname();

  return async ({
    privateKey,
    noRedirect,
    token
  }: UseOnLoginType & {
    noRedirect?: boolean;
    token?: string;
  }) => {
    // Stage the private key for the custom provider's constructor, then create + login.
    stageFileLoginPrivateKey(privateKey);

    const provider = await ProviderFactory.create({
      type: FILE_LOGIN_PROVIDER_TYPE
    });

    // A pre-fetched hook token (HooksEnum.login dapp-integration) is passed through;
    // otherwise the framework initializes the nativeAuth token itself.
    await provider.login({ token: loginToken || token });

    if (noRedirect) {
      return;
    }

    if (!loggedInAddress) {
      navigate(getRedirectPathname(), { replace: true });
    }
  };
};
