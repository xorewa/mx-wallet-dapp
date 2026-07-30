import { useEffect, useState } from 'react';
import {
  faTableCellsLarge,
  faQuestion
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
  hasSeenOnboarding,
  NetworkStatsPanel,
  OnboardingModal,
  StakingTeaser
} from './components';
import MultiversXLogo from '../../assets/img/multiversx-logo.svg?react';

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
      <div className='flex min-h-screen flex-col bg-neutral-950 text-neutral-200'>
        <SecurityWarningBar />

        <header className='flex items-center justify-between px-6 py-4'>
          <div className='flex items-center gap-2'>
            <MultiversXLogo className='h-6' />
            <span className='text-sm font-semibold text-neutral-100'>
              Wallet
            </span>
          </div>
          <div className='flex items-center gap-2'>
            <NetworkSwitcher />
            <button
              type='button'
              aria-label='Help'
              className='flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
            >
              <FontAwesomeIcon icon={faQuestion} className='h-3.5 w-3.5' />
            </button>
            <button
              type='button'
              aria-label='Apps'
              className='flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
            >
              <FontAwesomeIcon
                icon={faTableCellsLarge}
                className='h-3.5 w-3.5'
              />
            </button>
          </div>
        </header>

        <main className='mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 pb-10'>
          <div className='rounded-medium bg-neutral-900 p-8'>
            <h1 className='max-w-xl text-3xl font-semibold text-neutral-100'>
              Securely store, transfer and swap tokens and collectibles.{' '}
              <span className='text-neutral-500'>
                Connect to Web3 apps on the MultiversX blockchain.
              </span>
            </h1>

            <div className='mt-6 flex gap-3'>
              <button
                type='button'
                onClick={handleCreateClick}
                className='rounded-low bg-brand px-4 py-2.5 text-sm font-semibold text-neutral-900'
              >
                Create a new wallet
              </button>
              <MxLink
                to={RouteNamesEnum.unlock}
                className='rounded-low bg-neutral-800 px-4 py-2.5 text-sm font-semibold text-neutral-200 hover:bg-neutral-700'
              >
                I already have a wallet
              </MxLink>
            </div>

            <div className='mt-8'>
              <NetworkStatsPanel />
            </div>
          </div>

          <StakingTeaser />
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
