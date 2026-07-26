import { useSelector } from 'react-redux';
import { hookSelector } from 'redux/selectors';
import {
  PostMessageListener,
  SendModals,
  SignModals,
  RedirectWebviewLogin
} from './components';

/**
 * App-wide utility overlays. The v4 `TransactionsToastList` / `NotificationModal` /
 * `AxiosInterceptorContext.Listener` were removed — sdk-dapp v5 initializes the
 * ToastManager / NotificationsFeedManager / axios interceptors in `initApp`
 * (index.tsx), so no React mounts are needed for them here. Only the wallet's own
 * sign/send modal + webview/hook listeners remain.
 */
export const Utilities = () => {
  const { type: hook } = useSelector(hookSelector);

  const SignTransactionsModals = hook ? SignModals : SendModals;

  return (
    <>
      <SignTransactionsModals />
      <PostMessageListener />
      <RedirectWebviewLogin />
    </>
  );
};
