import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { useSelector } from 'react-redux';
import { useSendTransactions } from 'hooks';
import {
  AccountTransactionsFactory,
  Address,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { useGetAccount, useGetNetworkConfig } from 'lib/sdkDapp';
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
  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const { activeNetwork } = useSelector(networkSelector);
  const { sendTransactions, transactionStatus } = useSendTransactions({
    redirectRoute: RouteNamesEnum.guardian
  });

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

    (async () => {
      try {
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
      } catch {
        if (!cancelled) {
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
      await provider.verifyCode({ code, guardian: guardianAddress });
      setError('');
      setStep('confirm');
    } catch {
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
