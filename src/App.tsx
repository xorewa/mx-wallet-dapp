import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';
import {
  EnvironmentsEnum
} from '@multiversx/sdk-dapp/out/types/enums.types';
import { initApp } from '@multiversx/sdk-dapp/out/methods/initApp/initApp';
import { getStore } from '@multiversx/sdk-dapp/out/store/store';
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
 * The returned Promise<void> is tracked via the isSdkInitialized flag below.
 * (W-M1 fix: initApp is awaited in the readiness gate, not discarded.)
 */
let isSdkInitialized = false;
let sdkInitPromise: Promise<void> | null = null;

const ensureSdkInitialized = (): Promise<void> => {
  if (isSdkInitialized) return Promise.resolve();
  if (!sdkInitPromise) {
    sdkInitPromise = initApp({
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
    }).then(() => {
      isSdkInitialized = true;
    }).catch((error) => {
      console.error('initApp failed:', error);
      // Don't set isSdkInitialized — app will show loading forever
      // This is better than a white screen with no indication of failure
      sdkInitPromise = null; // Allow retry
      throw error;
    });
  }
  return sdkInitPromise;
};

/**
 * Wait for the SDK to initialize AND the store to rehydrate.
 * (W-M2 fix: instead of polling getIsLoggedIn() !== undefined (always true),
 * we check that the zustand store has been initialized via getStore().)
 */
const useStoreReady = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let disposed = false;

    const initialize = async () => {
      try {
        // Step 1: Wait for initApp to complete
        await ensureSdkInitialized();
        if (disposed) return;

        // Step 2: Wait for the zustand store to be available
        // getStore() throws if the store hasn't been created yet
        const checkStoreReady = () => {
          try {
            const sdkStore = getStore();
            if (sdkStore && !disposed) {
              // Store exists — verify it has a state (not just empty)
              const state = sdkStore.getState();
              if (state && !disposed) {
                setIsReady(true);
                return;
              }
            }
          } catch {
            // Store not ready yet
          }
          if (!disposed) {
            setTimeout(checkStoreReady, 100);
          }
        };
        checkStoreReady();
      } catch (error) {
        // initApp failed — show error state
        console.error('SDK initialization failed:', error);
        if (!disposed) setIsReady(true); // Show app anyway so user sees error
      }
    };

    initialize();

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
