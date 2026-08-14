import { faQrcode, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useGetNetworkConfig } from 'lib/sdkDapp';
import { useWalletConnectLogin } from '../../hooks';
import { CanopyBadge } from '../CanopyBadge';

interface XPortalHeroCardProps {
  onLoginSuccess: () => void;
}

// "Canopy Split" primary QR block (canopy-unlock-dev-spec.md §4.1 / prototype
// .s1-primary): real, live WalletConnect v2 pairing QR -- sdk-dapp mounts its
// own <mvx-wallet-connect> web component into the anchor div below once
// useWalletConnectLogin's provider.init() resolves, so no QR-rendering code
// is written here. Until a real WalletConnect Cloud project ID is
// configured (see src/config/sharedConfig.ts), this honestly shows a
// "not configured" state rather than a fake/broken QR.
export const XPortalHeroCard = ({ onLoginSuccess }: XPortalHeroCardProps) => {
  const { anchorRef, state, error, refresh } =
    useWalletConnectLogin(onLoginSuccess);
  const {
    network: { name: networkName }
  } = useGetNetworkConfig();
  const isUnconfigured = state === 'unconfigured';

  return (
    <div
      className='mb-7 flex items-start gap-5 rounded-[10px] border border-canopy-forestDim p-5 font-canopySans'
      style={{
        background: 'linear-gradient(135deg, rgba(62,122,87,0.12), transparent)'
      }}
    >
      <div
        role='group'
        aria-label='Scan this code with the xPortal app to connect'
        className='relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[6px] bg-canopy-bg'
      >
        {/* Always mounted (not conditionally rendered) so the ref is stable
            for useWalletConnectLogin's effect regardless of `state`. */}
        <div ref={anchorRef} className='h-full w-full' />

        {isUnconfigured && (
          <div className='absolute inset-0 flex flex-col items-center justify-center gap-1 px-1 text-center text-[9px] leading-tight text-canopy-offDim'>
            <FontAwesomeIcon icon={faQrcode} className='h-4 w-4' />
            Not configured
          </div>
        )}

        {state === 'connecting' && (
          <div className='absolute inset-0 flex items-center justify-center bg-canopy-bg'>
            <FontAwesomeIcon
              icon={faSpinner}
              className='h-5 w-5 animate-spin text-canopy-offDim motion-reduce:animate-none'
            />
          </div>
        )}

        {(state === 'expired' || state === 'error') && (
          <div
            aria-live='polite'
            className='absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-canopy-bg/90 px-1 text-center'
          >
            <span className='text-[9px] text-canopy-off'>
              {state === 'expired' ? 'Code expired' : 'Connection failed'}
            </span>
            <button
              type='button'
              onClick={refresh}
              className='rounded-full border border-canopy-lineStrong px-2 py-0.5 text-[9px] text-canopy-off transition-colors hover:border-canopy-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
            >
              Refresh
            </button>
          </div>
        )}
      </div>

      <div className='min-w-0 flex-1'>
        <div className='mb-1 flex items-center gap-2'>
          <strong className='text-[15.5px] font-medium text-canopy-off'>
            Scan with xPortal
          </strong>
          {isUnconfigured ? (
            <CanopyBadge variant='muted'>{`Not available on ${networkName}`}</CanopyBadge>
          ) : (
            <CanopyBadge>On-Chain 2FA</CanopyBadge>
          )}
        </div>
        {isUnconfigured ? (
          <p className='mb-2 text-[13px] text-canopy-offDim'>
            xPortal is MultiversX&apos;s mobile wallet app. QR sign-in needs a
            WalletConnect project configured for this network — it isn&apos;t
            yet, so use a method below.
          </p>
        ) : (
          <p className='mb-2 text-[13px] text-canopy-offDim'>
            Fastest way in — open the app and point your camera here.
          </p>
        )}
        <div className='text-[12.5px] text-canopy-offDim'>
          {isUnconfigured ? 'No app yet?' : 'Need the app?'}{' '}
          <a
            href='https://xportal.com/'
            target='_blank'
            rel='noreferrer'
            className='text-canopy-gold underline decoration-1 underline-offset-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
          >
            Get xPortal {isUnconfigured && '↗'}
          </a>
        </div>
        {state === 'error' && error && (
          <p
            aria-live='polite'
            className='mt-2 text-[12px] text-canopy-terracotta'
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
