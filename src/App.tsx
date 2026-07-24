import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';
import {
  EnvironmentsEnum
} from '@multiversx/sdk-dapp/out/types/enums.types';
import { initApp } from '@multiversx/sdk-dapp/out/methods/initApp/initApp';
import { getIsLoggedIn } from '@multiversx/sdk-dapp/out/methods/account/getIsLoggedIn';
import { Layout, Utilities } from 'components';
import { apiTimeout, walletConnectV2ProjectId } from 'config';
import { getWebviewToken } from 'lib';
import { PageNotFound, Unlock } from 'pages';
import { setIsWebview } from 'redux/slices';
import { routeNames, routes } from 'routes';
import { store } from './redux/store';
import { persistor } from './redux/store';
import { useDispatch } from 'react-redux';

const isWebview = Boolean(getWebviewToken());

/**
 * Boot sdk-dapp v5 at module level (outside React).
 * This replaces the v4 <DappProvider> wrapper.
 * environment determines which network config to load.
 */
initApp({
  dAppConfig: {
    environment: EnvironmentsEnum.devnet,
    nativeAuth: true,
    network: {
      apiTimeout: String(apiTimeout)
    },
    providers: {
      walletConnect: {
        walletConnectV2ProjectId
      }
    }
  }
});

/**
 * Wait for the store to rehydrate before rendering.
 * getIsLoggedIn() returns undefined until the Zustand store is ready.
 */
const useStoreReady = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let disposed = false;

    const checkReady = () => {
      try {
        if (getIsLoggedIn() !== undefined) {
          if (!disposed) setIsReady(true);
          return;
        }
      } catch {
        if (!disposed) setIsReady(true);
        return;
      }
      if (!disposed) {
        setTimeout(checkReady, 100);
      }
    };

    checkReady();

    return () => {
      disposed = true;
    };
  }, []);

  return isReady;
};

const AppContent = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (isWebview) {
      dispatch(setIsWebview(true));
    }
  }, [dispatch]);

  return (
    <Layout>
      <Routes>
        <Route path={routeNames.unlock} element={<Unlock />} />
        {routes.map((route) => (
          <Route
            path={route.path}
            key={`route-key-'${route.path}`}
            element={<route.component />}
          />
        ))}
        <Route path='*' element={<PageNotFound />} />
      </Routes>
      <Utilities />
    </Layout>
  );
};

const MainApp = () => {
  const isReady = useStoreReady();

  if (!isReady) {
    return (
      <div className='flex h-screen items-center justify-center'>
        <div className='h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent' />
      </div>
    );
  }

  return <AppContent />;
};

const ProviderApp = () => (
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
