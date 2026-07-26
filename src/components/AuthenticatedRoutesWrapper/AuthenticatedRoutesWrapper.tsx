import { PropsWithChildren, useEffect } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useGetIsLoggedIn } from 'lib';
import { RouteType } from 'types/sdkDapp.types';

/**
 * Local `AuthenticatedRoutesWrapper` — v5-native replacement for the v4 component
 * (removed in sdk-dapp v5; v5's idiom is a local redirect wrapper, cf. the official
 * template's `AuthRedirectWrapper`). Preserves the wallet's v4 call contract
 * (`routes`, `unlockRoute`, `onRedirect`): when the current route requires auth and
 * the user is logged out, redirect away (via `onRedirect`, falling back to
 * navigating to `unlockRoute`).
 */

export interface AuthenticatedRoutesWrapperPropsType extends PropsWithChildren {
  routes: RouteType[];
  unlockRoute: string;
  onRedirect?: () => void;
}

export const AuthenticatedRoutesWrapper = ({
  routes,
  unlockRoute,
  onRedirect,
  children
}: AuthenticatedRoutesWrapperPropsType) => {
  const isLoggedIn = useGetIsLoggedIn();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const currentRoute = routes.find((route) => matchPath(route.path, pathname));
  const requireAuth = Boolean(currentRoute?.authenticatedRoute);

  useEffect(() => {
    if (!isLoggedIn && requireAuth) {
      if (onRedirect) {
        onRedirect();
      } else {
        navigate(unlockRoute);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, pathname]);

  if (!isLoggedIn && requireAuth) {
    // redirect in flight (effect above); render nothing in the meantime.
    return null;
  }

  return <>{children}</>;
};
