import { Provider } from 'react-redux';
import {
  BrowserRouter as Router,
  matchPath,
  Route,
  Routes,
  useLocation
} from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';
import { AxiosInterceptor } from 'components/AxiosInterceptor';
import { AuthenticatedLayout, Layout } from 'components/Layout';
import { Utilities } from 'components/Utilities';

import { PageNotFound } from 'pages';
import { routes } from 'routes';
import { persistor, store } from './redux/store';

const useIsAuthenticatedRoute = () => {
  const { pathname } = useLocation();

  return routes.some((route) => {
    if (matchPath(route.path, pathname)) {
      return Boolean(route.authenticatedRoute);
    }

    return route.children?.some(
      (child) =>
        matchPath(child.path, pathname) && Boolean(route.authenticatedRoute)
    );
  });
};

const AppContent = () => {
  const isAuthenticatedRoute = useIsAuthenticatedRoute();
  const ActiveLayout = isAuthenticatedRoute ? AuthenticatedLayout : Layout;
  const location = useLocation();
  // Tool routes (Sign Message, Faucet, Issue Token/NFT, Send, ...) are opened
  // via navigate(path, { state: { backgroundLocation } }) from Sidebar/ActionRail,
  // matching the reference's mechanism: the URL changes, but the page you were
  // on keeps rendering (dimmed) behind the tool as a modal, instead of being
  // replaced by it. See Sidebar.tsx/ActionRail.tsx for the navigation side.
  const backgroundLocation = (
    location.state as { backgroundLocation?: typeof location } | null
  )?.backgroundLocation;

  const baseRoutes = routes.filter((route) => !route.isToolModal);
  const toolModalRoutes = routes.filter((route) => route.isToolModal);

  return (
    <>
      <ActiveLayout>
        <Routes location={backgroundLocation || location}>
          {baseRoutes.map((route) => (
            <Route
              key={`route-key-${route.path}`}
              path={route.path}
              element={<route.component />}
            >
              {route.children?.map((child) => (
                <Route
                  key={`route-key-${route.path}-${child.path}`}
                  path={child.path}
                  element={<child.component />}
                />
              ))}
            </Route>
          ))}
          {/* Direct navigation/refresh with no background location: render
              tool routes standalone inside the normal layout (no dimmed
              page behind them, since there isn't one). */}
          {!backgroundLocation &&
            toolModalRoutes.map((route) => (
              <Route
                key={`route-key-${route.path}`}
                path={route.path}
                element={<route.component />}
              />
            ))}
          <Route path='*' element={<PageNotFound />} />
        </Routes>
        <Utilities />
      </ActiveLayout>

      {backgroundLocation && (
        <Routes>
          {toolModalRoutes.map((route) => (
            <Route
              key={`modal-route-key-${route.path}`}
              path={route.path}
              element={<route.component />}
            />
          ))}
        </Routes>
      )}
    </>
  );
};

export const MainApp = () => {
  return (
    <AxiosInterceptor>
      <AppContent />
    </AxiosInterceptor>
  );
};

export const ProviderApp = () => (
  <Provider store={store}>
    <PersistGate persistor={persistor} loading={null}>
      <MainApp />
    </PersistGate>
  </Provider>
);

export const App = () => (
  <Router>
    <ProviderApp />
  </Router>
);
