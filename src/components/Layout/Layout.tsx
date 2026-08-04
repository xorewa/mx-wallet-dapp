import type { PropsWithChildren } from 'react';
import { useLocation } from 'react-router-dom';
import { RouteNamesEnum } from 'localConstants/routes';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';
import { AuthRedirectWrapper } from 'wrappers/AuthRedirectWrapper';
import { Footer } from './Footer';
import { Header } from './Header';

// Routes reachable while logged out that AuthRedirectWrapper's own hardcoded
// allowlist (unlock/home only) doesn't know about — without this they bounce
// straight back to /unlock (found via "Create new wallet" not working).
const PUBLIC_NO_REDIRECT_ROUTES: string[] = [RouteNamesEnum.disclaimer];

// Unlock, Create and Recover are all children of Home's route (they render
// as a modal overlaying Home via its <Outlet/>), so they share Home's
// full-bleed page bypass — matching the live reference, which has no shared
// chrome on any of these routes.
const HOME_OWNED_ROUTES: string[] = [
  RouteNamesEnum.home,
  RouteNamesEnum.unlock,
  CreateRecoverRoutesEnum.create,
  CreateRecoverRoutesEnum.recover
];

export const Layout = ({ children }: PropsWithChildren) => {
  const { pathname } = useLocation();

  if (HOME_OWNED_ROUTES.includes(pathname)) {
    return (
      <AuthRedirectWrapper requireAuth={false}>{children}</AuthRedirectWrapper>
    );
  }

  const requireAuth = !PUBLIC_NO_REDIRECT_ROUTES.includes(pathname);

  return (
    <div className='flex min-h-screen flex-col bg-neutral-900'>
      <Header />
      <main className='flex flex-grow items-stretch justify-center py-6 px-3'>
        <AuthRedirectWrapper requireAuth={requireAuth}>
          {children}
        </AuthRedirectWrapper>
      </main>
      <Footer />
    </div>
  );
};
