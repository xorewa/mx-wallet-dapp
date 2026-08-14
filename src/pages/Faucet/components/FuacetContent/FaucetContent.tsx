import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSetNativeAuthInterceptors } from 'components/AxiosInterceptor/helpers';
import { Loader } from 'components/Loader';
import { useSignMessage } from 'components/NetworkSwitcher/hooks/useSignMessage';
import {
  refreshAccount,
  refreshNativeAuthTokenLogin,
  useGetAccountInfo,
  useGetLoginInfo
} from 'lib/sdkDapp';
import {
  useGetFaucetSettingsQuery,
  useRequestFundsMutation
} from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { FaucetCooldown } from '../FaucetCooldown';
import { FaucetError } from '../FaucetError';
import { FaucetScreen } from '../FaucetScreen';
import { FaucetSuccess } from '../FaucetSuccess';

export const FaucetContent = ({ onCancel }: { onCancel: () => void }) => {
  const ref = useRef(null);
  const [getFunds, { isLoading, isSuccess }] = useRequestFundsMutation();
  const [fundsReceived, setFundsReceived] = useState(false);
  const [requestFailed, setRequestFailed] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const { websocketEvent } = useGetAccountInfo();
  const { data: settings, error: settingsError } = useGetFaucetSettingsQuery();
  const { activeNetwork } = useSelector(networkSelector);
  const { isLoggedIn } = useGetLoginInfo();
  const { setNativeAuthTokenInterceptors } = useSetNativeAuthInterceptors();
  const signMessage = useSignMessage();

  useEffect(() => {
    if (isSuccess && fundsReceived) {
      refreshAccount();
    }
  }, [isSuccess, fundsReceived, websocketEvent]);

  const handleRequestClick = async (captcha: string) => {
    setRequestFailed('');
    setCooldownSeconds(0);

    // Refresh-before-call: after a network switch the nativeAuth token can be
    // stale or null, which makes the faucet POST go out unauthenticated (403).
    // Re-mint the token for the current network right before the request and
    // only proceed if we actually got one. refreshNativeAuthTokenLogin returns
    // null (not throw) when it can't init, so check the value explicitly.
    if (isLoggedIn) {
      try {
        // Re-mint the native-auth token right before the request so a network
        // switch can't leave a stale/null token (which caused the faucet POST to
        // go out unauthenticated -> 403).
        const nativeAuthToken = await refreshNativeAuthTokenLogin({
          signMessageCallback: signMessage,
          nativeAuthClientConfig: {
            apiAddress: activeNetwork.apiAddress,
            // NativeAuthClientConfig defaults `origin` to
            // window.location.hostname (bare host, no scheme/port), which
            // can never match a full-origin acceptedOrigins entry like
            // 'https://localhost:3005' on the extras-service side -- every
            // token minted this way would be rejected as Forbidden
            // regardless of acceptedOrigins config. Assert the real origin
            // explicitly so it actually matches.
            origin: window.location.origin
          }
        });

        if (!nativeAuthToken) {
          setRequestFailed('Authentication required. Please sign to continue.');
          return;
        }

        setNativeAuthTokenInterceptors(nativeAuthToken);
      } catch (error) {
        setRequestFailed('Authentication required. Please sign to continue.');
        return;
      }
    }

    const response = await getFunds(captcha);

    if ('error' in response) {
      const errorData = (response.error as any).data;

      // The faucet returns the remaining cooldown (seconds) in the 429 body.
      // When present, show a live countdown instead of the flat failure message.
      const remainingSeconds = Number(errorData?.remainingSeconds);
      if (Number.isFinite(remainingSeconds) && remainingSeconds > 0) {
        setCooldownSeconds(remainingSeconds);
        return;
      }

      setRequestFailed(
        errorData?.message || 'The faucet is available once every 24 hours.'
      );

      return;
    }

    if (ref.current !== null && 'data' in response) {
      setFundsReceived(true);
    }
  };

  if (settingsError) {
    return (
      <FaucetError
        message='Faucet not available. Try again later.'
        onDismiss={onCancel}
      />
    );
  }

  if (!settings?.token) {
    return <Loader />;
  }

  if (requestFailed) {
    return <FaucetError message={requestFailed} onDismiss={onCancel} />;
  }

  if (cooldownSeconds > 0) {
    return (
      <FaucetCooldown
        initialSeconds={cooldownSeconds}
        token={settings.token}
        onComplete={() => setCooldownSeconds(0)}
        onDismiss={onCancel}
      />
    );
  }

  const showFaucetScreen = !fundsReceived && !isSuccess;

  return (
    <div ref={ref} className='flex flex-col flex-grow'>
      {showFaucetScreen ? (
        <FaucetScreen
          settings={settings}
          onRequestClick={handleRequestClick}
          isLoading={isLoading}
          onCancel={onCancel}
        />
      ) : (
        <FaucetSuccess token={settings.token} onDismiss={onCancel} />
      )}
    </div>
  );
};
