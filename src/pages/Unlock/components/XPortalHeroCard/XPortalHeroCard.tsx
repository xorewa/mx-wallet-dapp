import MultiversXLogo from '../../../../assets/img/multiversx-logo.svg?react';

// WalletConnect (xPortal QR login) isn't wired yet — this fork's NetworkType
// has no walletConnectV2ProjectId/relay config, so there's nothing real to
// mount here. Shown as a coming-soon state rather than a broken QR/error.
export const XPortalHeroCard = () => {
  return (
    <div className='relative overflow-hidden rounded-medium bg-black p-8'>
      <div className='flex flex-col justify-between gap-6 sm:flex-row'>
        <div className='flex flex-col justify-center gap-3'>
          <div className='flex items-center gap-2'>
            <MultiversXLogo className='h-7' />
            <span className='text-xl font-semibold text-neutral-100'>
              Portal
            </span>
            <span className='rounded-full border border-brand px-2 py-0.5 text-[10px] text-brand'>
              On-Chain 2FA
            </span>
          </div>
          <p className='max-w-sm text-sm text-neutral-300'>
            <span className='font-semibold text-neutral-100'>
              Connect effortlessly.
            </span>{' '}
            Scan the QR code with your xPortal app.
          </p>
          <p className='text-xs text-neutral-500'>
            Don&apos;t have the app?{' '}
            <a
              href='https://xportal.com/'
              target='_blank'
              rel='noreferrer'
              className='text-brand hover:underline'
            >
              Get xPortal.
            </a>
          </p>
          <p className='text-xs text-neutral-600'>
            QR login coming soon — WalletConnect isn&apos;t configured on this
            network yet.
          </p>
        </div>

        <div
          data-testid='xportal-qr-anchor'
          className='flex h-52 w-52 shrink-0 items-center justify-center self-center rounded-low bg-neutral-900 text-xs text-neutral-600'
        >
          Coming soon
        </div>
      </div>
    </div>
  );
};
