import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SecurityWarningBar } from 'components/SecurityWarningBar';
import { useGetLoginInfo } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import {
  AdvancedOptionsGrid,
  CanopyFooter,
  CanopyLeftPanel,
  CanopySectionLabel,
  DontHaveWalletPanel,
  NetworkPulsePanel,
  ProviderCards,
  UnlockHeader,
  XPortalHeroCard
} from './components';
import { useUnlockRedirect } from './hooks';

// "Canopy Split" Unlock screen (canopy-unlock-dev-spec.md, prototype screen
// #s1 in dharitri-unlock-concepts.html). SecurityWarningBar is kept exactly
// as before -- it isn't part of the spec, but removing it would drop a real
// security feature the spec never asked to remove.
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
    <div className='flex min-h-screen flex-col bg-canopy-bg text-canopy-off'>
      <SecurityWarningBar />
      <UnlockHeader />

      <div className='grid flex-1 grid-cols-1 min-[860px]:grid-cols-[20%_55%_25%]'>
        <CanopyLeftPanel />

        <main className='flex w-full flex-1 flex-col px-6 py-9 min-[860px]:px-10 min-[860px]:py-16 min-[860px]:pb-10'>
          <div className='mx-auto w-full max-w-[660px]'>
            <h1 className='mb-2 text-[34px] font-medium text-canopy-off'>
              Unlock your wallet
            </h1>
            <p className='mb-9 text-[14.5px] text-canopy-offDim'>
              This wallet holds Dharitri assets. It runs on MultiversX
              technology, so MultiversX-compatible signers work here too.
            </p>

            <XPortalHeroCard onLoginSuccess={onUnlockRedirect} />

            <CanopySectionLabel>Or connect with</CanopySectionLabel>
            <ProviderCards onLoginSuccess={onUnlockRedirect} />

            <div className='mt-[30px]'>
              <CanopySectionLabel>From a file or phrase</CanopySectionLabel>
              <AdvancedOptionsGrid
                onLoginSuccess={onUnlockRedirect}
                autoOpenKeystore={autoOpenKeystore}
              />
            </div>

            <div className='mt-[30px] border-t border-canopy-line pt-[22px]'>
              <DontHaveWalletPanel />
            </div>
          </div>
        </main>

        {/* 3rd panel: replaces the earlier stock-photo treatment with real,
            live network data (NetworkPulsePanel) per the user-provided
            reference mockup. Hidden below 860px along with the grid
            collapsing to a single column. */}
        <div className='relative hidden border-l border-canopy-line min-[860px]:block'>
          <NetworkPulsePanel />
        </div>
      </div>

      <CanopyFooter />
    </div>
  );
};
