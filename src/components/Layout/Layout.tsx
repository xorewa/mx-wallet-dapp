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
const PUBLIC_NO_REDIRECT_ROUTES: string[] = [
  RouteNamesEnum.disclaimer,
  CreateRecoverRoutesEnum.create,
  CreateRecoverRoutesEnum.recover
];

export const Layout = ({ children }: PropsWithChildren) => {
  const { pathname } = useLocation();

  // Unlock renders its own full-bleed page (warning bar, header, footer) —
  // matching the live reference, which has no shared chrome on this route.
  if (pathname === RouteNamesEnum.unlock) {
    return (
      <AuthRedirectWrapper requireAuth={false}>{children}</AuthRedirectWrapper>
    );
  }

  const requireAuth = !PUBLIC_NO_REDIRECT_ROUTES.includes(pathname);

  return (
    <div className='flex min-h-screen flex-col bg-slate-200'>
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
