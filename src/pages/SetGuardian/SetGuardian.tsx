import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { useSelector } from 'react-redux';
import { useSetNativeAuthInterceptors } from 'components/AxiosInterceptor/helpers';
import { useSignMessage } from 'components/NetworkSwitcher/hooks/useSignMessage';
import { useSendTransactions } from 'hooks';
import {
  AccountTransactionsFactory,
  Address,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import {
  getDefaultNativeAuthConfig,
  refreshNativeAuthTokenLogin,
  setNativeAuthConfig,
  useGetAccount,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import {
  GenericGuardianProvider,
  GuardianProviderFactory
} from 'lib/sdkGuardiansProvider';
import { RouteNamesEnum } from 'localConstants/routes';
import { networkSelector } from 'redux/selectors';

type WizardStep = 'loading' | 'scan' | 'verify' | 'confirm' | 'error';

// Builds a standard otpauth:// URI (RFC-compatible with any TOTP authenticator
// app) from the raw components the guardian service returns at registration
// -- the service hands back fields, not a ready-made URI.
const buildOtpUri = (otp: {
  host: string;
  issuer: string;
  account: string;
  secret: string;
  algorithm: string;
  digits: number;
  period: number;
}) =>
  `otpauth://${otp.host}/${encodeURIComponent(otp.issuer)}:${encodeURIComponent(
    otp.account
  )}?secret=${otp.secret}&issuer=${encodeURIComponent(otp.issuer)}&algorithm=${
    otp.algorithm
  }&digits=${otp.digits}&period=${otp.period}`;

export const SetGuardian = () => {
  const { address } = useGetAccount();
  const { account } = useGetAccountInfo();
  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const { activeNetwork } = useSelector(networkSelector);
  const { sendTransactions, transactionStatus } = useSendTransactions({
    redirectRoute: RouteNamesEnum.guardian
  });
  const { setNativeAuthTokenInterceptors } = useSetNativeAuthInterceptors();
  const signMessage = useSignMessage();

  // The wallet's nativeAuth token is minted once at login (or network
  // switch) and never refreshed on a timer. It embeds a recent block hash as
  // a freshness anchor, which the guardian service's NativeAuth validator
  // re-checks via GET {NetworkAddress}/blocks/{hash} -- on a chain-simulator-
  // backed network that prunes old blocks fast, a token that was fine at
  // login can already 401 by the time this page (or, for verify, the time it
  // takes to check an authenticator app) is reached. Re-minting right before
  // each guardian call keeps the staleness window to that request's own
  // round trip. setNativeAuthTokenInterceptors only patches the *default*
  // axios instance's interceptor -- the guardian SDK's ApiFetcher owns a
  // separate axios instance (see AxiosInterceptor.tsx), so its transformer
  // needs the fresh token set directly too, synchronously, rather than via a
  // Redux dispatch (whose consuming effect would race this call).
  const refreshGuardianAuth = async () => {
    const nativeAuthConfig = getDefaultNativeAuthConfig({
      apiAddress: activeNetwork.apiAddress
    });
    setNativeAuthConfig(nativeAuthConfig);
    const freshNativeAuthToken = await refreshNativeAuthTokenLogin({
      signMessageCallback: signMessage,
      nativeAuthClientConfig: {
        apiAddress: activeNetwork.apiAddress,
        origin: window.location.origin
      }
    });
    setNativeAuthTokenInterceptors(freshNativeAuthToken);
    GuardianProviderFactory.setRequestTransformer((config) => ({
      ...config,
      headers: {
        ...config.headers,
        Authorization: `Bearer ${freshNativeAuthToken}`
      }
    }));
  };

  const [step, setStep] = useState<WizardStep>('loading');
  const [provider, setProvider] = useState<GenericGuardianProvider>();
  const [guardianAddress, setGuardianAddress] = useState('');
  const [otpUri, setOtpUri] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    // Guardian.tsx already hides/disables the button that opens this page
    // when the active network has no guardianServiceUrl (e.g. devnet/mainnet/
    // testnet, which point at MultiversX's own extras-api with no guardian
    // endpoints) -- but this page is also reachable by direct URL, so it
    // needs the same guard itself. Without it, createProvider() below
    // predictably fails against a network with no registered service,
    // logging a console error for a call that was never going to succeed.
    if (!activeNetwork.guardianServiceUrl) {
      setError('Guardian is not available on this network.');
      setStep('error');
      return;
    }

    // Guardian.tsx's own CTAs already hide/guide around the cases below (see
    // `hasActivatableGuardian` there) -- but that's a UI-level gate on
    // specific entry points, not a guarantee. This page is independently
    // reachable (direct URL, browser back/forward, or simply still being
    // open from an earlier visit), and re-running registration here doesn't
    // error -- SetGuardian can be called again at the protocol level, it
    // just overwrites whatever guardian was pending and restarts its
    // cooldown from scratch. Silently allowing that is what actually caused
    // a real guardian that had already cleared its cooldown -- ready to
    // activate with zero further wait -- to get thrown away for a brand new
    // one, so that specific case is guarded here too, independent of
    // whichever page the user arrived from.
    //
    // account.isGuarded on its own is deliberately NOT blocked here anymore:
    // verified directly against mx-chain-go (process/guardian/guardedAccount.go,
    // updateGuardians()) that SetGuardian is protocol-exempt from needing the
    // current guardian's co-signature even while already guarded -- calling
    // it again just adds a second, pending guardian slot alongside the
    // active one, without touching the active one. That's the account's
    // real recovery path if its authenticator device is lost: register a
    // replacement, wait out the same cooldown, and the newer guardian
    // automatically becomes the active one for co-signing once its
    // activation epoch passes -- no action from the (possibly lost) old
    // device required at any point. Blocking on isGuarded here would close
    // off that path entirely, since Remove is the only other guarded-state
    // action and it explicitly requires the very device that may be lost.
    if (account.pendingGuardianAddress) {
      setError(
        'A guardian registration is already pending activation on this account. Check the Guardian page for its status before registering another one.'
      );
      setStep('error');
      return;
    }

    if (account.activeGuardianAddress && !account.isGuarded) {
      setError(
        'A guardian is already set and ready to activate. Go to the Guardian page to activate it instead of registering a new one.'
      );
      setStep('error');
      return;
    }

    (async () => {
      try {
        await refreshGuardianAuth();

        const nextProvider = await GuardianProviderFactory.createProvider({
          address,
          apiAddress: activeNetwork.apiAddress,
          networkId: activeNetwork.id
        });
        const { guardianAddress: newGuardianAddress, otp } =
          await nextProvider.registerGuardian({ tag: 'wallet' });

        if (cancelled) {
          return;
        }

        setProvider(nextProvider);
        setGuardianAddress(newGuardianAddress);
        setOtpUri(buildOtpUri(otp));
        setStep('scan');
      } catch (err) {
        if (!cancelled) {
          console.error('Set Guardian failed', err);
          setError(
            'Could not reach the guardian service on this network. Try again later.'
          );
          setStep('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVerify = async () => {
    if (!provider) {
      return;
    }

    try {
      await refreshGuardianAuth();
      await provider.verifyCode({ code, guardian: guardianAddress });
      setError('');
      setStep('confirm');
    } catch (err) {
      console.error('Guardian verify-code failed', err);
      setError('Incorrect code. Check your authenticator app and try again.');
    }
  };

  const handleConfirmOnChain = async () => {
    const factory = new AccountTransactionsFactory({
      config: new TransactionsFactoryConfig({ chainID: chainId })
    });
    const transaction = await factory.createTransactionForSettingGuardian(
      new Address(address),
      {
        guardianAddress: new Address(guardianAddress),
        serviceID: activeNetwork.guardianServiceId ?? ''
      }
    );

    await sendTransactions([transaction]);
  };

  if (step === 'loading') {
    return (
      <div className='flex flex-col items-center gap-4 p-8 text-neutral-300'>
        Setting up your guardian...
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className='flex flex-col items-center gap-4 p-8 text-center text-neutral-300'>
        {error}
      </div>
    );
  }

  if (step === 'scan') {
    return (
      <div className='flex flex-col items-center gap-5 p-8'>
        <p className='text-center text-sm text-neutral-400'>
          Scan this QR code with an authenticator app (Google Authenticator,
          Authy, or similar), then enter the current code below.
        </p>
        <QRCode
          className='rounded-lg border-8 border-white bg-white'
          value={otpUri}
          size={180}
          fgColor='#030712'
        />
        <input
          autoFocus
          inputMode='numeric'
          placeholder='6-digit code'
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className='w-full rounded-low border border-neutral-700 bg-neutral-900 px-4 py-3 text-center text-lg tracking-[0.3em] text-neutral-100 outline-none focus:border-brand'
        />
        {error && <p className='text-sm text-danger-400'>{error}</p>}
        <button
          type='button'
          onClick={handleVerify}
          disabled={code.trim().length === 0}
          className='w-full rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
        >
          Verify code
        </button>
      </div>
    );
  }

  return (
    <div className='flex flex-col items-center gap-5 p-8 text-center'>
      <p className='text-sm text-neutral-400'>
        Your authenticator app is confirmed. Finish by sending the on-chain
        transaction that assigns this guardian to your account. It won&apos;t
        become active until after a mandatory cooldown period.
      </p>
      <button
        type='button'
        onClick={handleConfirmOnChain}
        disabled={transactionStatus === 'pending'}
        className='w-full rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
      >
        {transactionStatus === 'pending' ? 'Confirming...' : 'Set guardian'}
      </button>
    </div>
  );
};
