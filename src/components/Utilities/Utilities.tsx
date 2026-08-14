import {
  DrwaTransactionsTracker,
  PostMessageListener,
  RedirectWebviewLogin
} from './components';

export const Utilities = () => {
  return (
    <>
      <DrwaTransactionsTracker />
      <PostMessageListener />
      <RedirectWebviewLogin />
    </>
  );
};
