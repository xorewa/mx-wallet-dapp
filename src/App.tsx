import { useEffect } from 'react';
import { Provider, useDispatch } from 'react-redux';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';
import { Layout } from 'components';
import { PageNotFound, Unlock } from 'pages';
import { setIsWebview } from 'redux/slices';
import { routeNames, routes } from 'routes';
import { useSetupHrp } from './hooks';
import { persistor, store } from './redux/store';

// TODO(M2.3/M2.6): rewire webview detection + keystore/PEM custom provider against v5
// (`getAccountProvider`, `ProviderFactory`, v5 webview strategy). v4 `DappProvider`,
// `AxiosInterceptorContext` and the v4 modal/toast components were removed — v5
// initializes ToastManager/TransactionManager/LogoutManager/webview in `initApp` (index.tsx).
const isWebview = false;

const AppContent = () => {
  useSetupHrp();

  const dispatch = useDispatch();

  useEffect(() => {
    if (isWebview) {
      dispatch(setIsWebview(true));
    }
  }, []);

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
    </Layout>
  );
};

export const MainApp = () => {
  return <AppContent />;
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
