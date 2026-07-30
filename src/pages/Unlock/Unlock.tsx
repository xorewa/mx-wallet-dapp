import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Footer } from 'components/Layout/Footer';
import { SecurityWarningBar } from 'components/SecurityWarningBar';
import { useGetLoginInfo } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import {
  AdvancedOptionsGrid,
  DontHaveWalletPanel,
  ProviderCards,
  UnlockHeader,
  XPortalHeroCard
} from './components';
import { useUnlockRedirect } from './hooks';

export const Unlock = () => {
  const onUnlockRedirect = useUnlockRedirect();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn } = useGetLoginInfo();
  // Set after creating/recovering a wallet, so the user lands straight on the
  // Keystore login modal instead of the generic connect screen.
  const autoOpenKeystore = Boolean(
    (location.state as { autoOpenKeystore?: boolean } | null)?.autoOpenKeystore
  );

  useEffect(() => {
    if (isLoggedIn) {
      navigate(RouteNamesEnum.dashboard);
    }
  }, [isLoggedIn]);

  return (
    <div className='flex min-h-screen flex-col bg-neutral-950 text-neutral-200'>
      <SecurityWarningBar />
      <UnlockHeader />

      <main className='mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-6 pb-10'>
        <XPortalHeroCard />
        <ProviderCards onLoginSuccess={onUnlockRedirect} />
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr]'>
          <AdvancedOptionsGrid
            onLoginSuccess={onUnlockRedirect}
            autoOpenKeystore={autoOpenKeystore}
          />
          <DontHaveWalletPanel />
        </div>
      </main>

      <Footer />
    </div>
  );
};
