import type { PropsWithChildren } from 'react';
import { AuthRedirectWrapper } from 'wrappers/AuthRedirectWrapper';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

// ActionRail (Send/Receive/Swap/Sovereign-Transfer/Guardian floating rail)
// is retired -- every real action it held now lives inside the Dashboard's
// CanopyBalanceHero pill row / Guardian CTA (canopy-dashboard-dev-spec.md
// §1: "do not move these back into four floating circular buttons"). Kept
// out of the component tree here once every migrated action was verified
// live; ActionRail.tsx itself removed in the same change.
//
// No page-level Footer here -- Section A of the design handoff moved
// build info + Disclaimer into the Sidebar itself (see its own mt-auto
// block), since a full-width footer under the scroll area is what created
// the dead space complained about on shorter pages. Footer.tsx still exists
// for Home.tsx's pre-auth Landing page, which isn't part of this layout.
export const AuthenticatedLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className='flex h-screen flex-col overflow-hidden bg-canopy-bg text-canopy-off'>
      <TopBar />
      <div className='flex min-h-0 flex-1 overflow-y-auto'>
        <Sidebar />
        <main className='flex flex-1 flex-col px-7 pb-8 pt-6'>
          <AuthRedirectWrapper>{children}</AuthRedirectWrapper>
        </main>
      </div>
    </div>
  );
};
