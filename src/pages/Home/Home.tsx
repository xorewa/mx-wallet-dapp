import { useEffect, useState } from 'react';
import {
  faQuestion,
  faTableCellsLarge
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Outlet, useMatch, useNavigate } from 'react-router-dom';
import { Footer } from 'components/Layout/Footer';
import { MxLink } from 'components/MxLink';
import { NetworkSwitcher } from 'components/NetworkSwitcher';
import { SecurityWarningBar } from 'components/SecurityWarningBar';
import { RouteNamesEnum } from 'localConstants/routes';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';
import { AuthRedirectWrapper } from 'wrappers';
import {
  EcosystemDiagram,
  FeatureGrid,
  hasSeenOnboarding,
  NetworkStatsPanel,
  OnboardingModal,
  StackSection,
  StakingTeaser
} from './components';

// "Canopy Landing" -- the pre-authentication entry page, rebuilt to replace
// the last remaining stock-MultiversX-template screen in this app (see
// linear-enchanting-candy.md for the full redesign plan/rationale). Header
// wordmark reuses the exact same real "Dharitri·Wallet" text pattern already
// shipped on the Unlock screen's UnlockHeader -- no logo image asset needed.
export const Home = () => {
  const navigate = useNavigate();
  // Unlock is a child route of Home; when it's active it owns the whole
  // page (see Layout's per-route bypass), so Home's own hero must not
  // render behind it.
  const isUnlockActive = Boolean(useMatch(RouteNamesEnum.unlock));
  // Create/Recover are also child routes of Home, but render as a modal
  // overlaying the hero (matching the reference site's mechanism) rather
  // than replacing it — so Home keeps rendering underneath.
  const isCreateActive = Boolean(useMatch(CreateRecoverRoutesEnum.create));
  const isRecoverActive = Boolean(useMatch(CreateRecoverRoutesEnum.recover));
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!isUnlockActive && !hasSeenOnboarding()) {
      setShowOnboarding(true);
    }
  }, [isUnlockActive]);

  if (isUnlockActive) {
    return <Outlet />;
  }

  // Matches the reference: the first click on "Create a new wallet" shows
  // onboarding (if not seen yet) instead of opening the create-wallet modal;
  // a second click is needed to actually open it.
  const handleCreateClick = () => {
    if (!hasSeenOnboarding()) {
      setShowOnboarding(true);
      return;
    }

    navigate(CreateRecoverRoutesEnum.create);
  };

  return (
    <AuthRedirectWrapper requireAuth={false}>
      <div className='flex min-h-screen flex-col bg-canopy-bg font-canopySans text-canopy-off'>
        <SecurityWarningBar />

        <header className='flex items-center justify-between border-b border-canopy-line px-6 py-[18px] sm:px-10'>
          <div className='flex items-center gap-1.5 text-sm font-semibold tracking-[0.01em]'>
            Dharitri<span className='text-canopy-gold'>·</span>Wallet
          </div>

          <nav className='hidden items-center gap-8 font-canopyMono text-[13px] text-canopy-offDim sm:flex'>
            <a href='#stack' className='hover:text-canopy-off'>
              Stack
            </a>
            <a href='#ecosystem' className='hover:text-canopy-off'>
              Ecosystem
            </a>
          </nav>

          <div className='flex items-center gap-2.5'>
            <NetworkSwitcher />
            <button
              type='button'
              aria-label='Help'
              className='flex h-[34px] w-[34px] items-center justify-center rounded-full border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2'
            >
              <FontAwesomeIcon icon={faQuestion} className='h-3.5 w-3.5' />
            </button>
            <button
              type='button'
              aria-label='Apps'
              className='flex h-[34px] w-[34px] items-center justify-center rounded-full border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2'
            >
              <FontAwesomeIcon
                icon={faTableCellsLarge}
                className='h-3.5 w-3.5'
              />
            </button>
          </div>
        </header>

        <main className='flex flex-1 flex-col'>
          <div
            className='border-b border-canopy-line px-6 py-14 sm:px-10 sm:py-20'
            style={{
              background: 'linear-gradient(160deg, #0D1B12 0%, #0A130E 70%)'
            }}
          >
            <div className='mx-auto max-w-6xl'>
              <p className='mb-3 font-canopyMono text-[12.5px] font-semibold uppercase tracking-[0.1em] text-canopy-gold'>
                Sovereign infrastructure
              </p>
              <h1 className='max-w-2xl text-[34px] font-medium leading-[1.2] text-canopy-off'>
                Store, move, and put your assets to work{' '}
                <span className='text-canopy-offDim'>— sovereignly.</span>
              </h1>
              <p className='mt-4 max-w-xl text-[15px] text-canopy-offDim'>
                Connect to the Dharitri stack: regulated real-world asset
                tokenization, satellite-verified carbon MRV, and cross-rail
                payments — all from one wallet you control.
              </p>

              <div className='mt-7 flex gap-3'>
                <button
                  type='button'
                  onClick={handleCreateClick}
                  className='rounded-low bg-brand px-4 py-2.5 text-sm font-semibold text-neutral-900'
                >
                  Create a new wallet
                </button>
                <MxLink
                  to={RouteNamesEnum.unlock}
                  className='rounded-low border border-canopy-lineStrong px-4 py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-bg2'
                >
                  I already have a wallet
                </MxLink>
              </div>

              <div className='mt-10'>
                <NetworkStatsPanel />
              </div>
            </div>
          </div>

          <StackSection />
          <FeatureGrid />

          <div className='border-t border-canopy-line px-6 py-14 sm:px-10'>
            <div className='mx-auto max-w-6xl'>
              <StakingTeaser />
            </div>
          </div>

          <EcosystemDiagram />
        </main>

        <Footer />

        {showOnboarding && (
          <OnboardingModal onClose={() => setShowOnboarding(false)} />
        )}

        {(isCreateActive || isRecoverActive) && <Outlet />}
      </div>
    </AuthRedirectWrapper>
  );
};
