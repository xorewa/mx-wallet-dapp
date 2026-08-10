import type { PropsWithChildren } from 'react';
import { AuthRedirectWrapper } from 'wrappers/AuthRedirectWrapper';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

// ActionRail (Send/Receive/Swap/Sovereign-Transfer/Guardian floating rail)
// is retired -- every real action it held now lives inside the Dashboard's
// CanopyBalanceHero pill row / Guardian CTA (canopy-dashboard-dev-spec.md
// §1: "do not move these back into four floating circular buttons"). Kept
// out of the component tree here once every migrated action was verified
// live; ActionRail.tsx itself removed in the same change.
export const AuthenticatedLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className='flex h-screen flex-col overflow-hidden bg-canopy-bg text-canopy-off'>
      <TopBar />
      <div className='flex min-h-0 flex-1 overflow-y-auto'>
        <Sidebar />
        <main className='flex flex-1 flex-col p-6'>
          <AuthRedirectWrapper>{children}</AuthRedirectWrapper>
        </main>
      </div>
      <Footer />
    </div>
  );
};
