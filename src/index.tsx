import './styles/globals.css';
import { createRoot } from 'react-dom/client';
import {
  networks,
  walletConnectV2ProjectId,
  walletConnectV2RelayAddress
} from 'config';
import {
  checkTransactionStatus,
  getState,
  getAccountProvider,
  initApp,
  loginInfoSelector,
  ProviderTypeEnum,
  pendingTransactionsSessionsSelector,
  setWebsocketEvent
} from 'lib/sdkDapp';
import { GuardianProvidersResolver } from 'lib/sdkGuardiansProvider';
import { FileProvider } from 'providers/FileProvider';
import { PasskeyWalletProvider } from 'providers/Passkey/PasskeyWalletProvider';
import { logoutAction } from 'redux/commonActions';
import { persistor, store } from 'redux/store';
import { FileProviderEnum, IFileProvider, IFileProviderOptions } from 'types';
import { getCurrentNetwork } from 'utils/api/getCurrentNetwork';
import { App } from './App';
import 'utils/adapter/gatewayAdapter';
import { KeystoreProvider } from './providers/Keystore/KeystoreProvider';
import { PemProvider } from './providers/Pem/PemProvider';

// Register every network that has a self-hosted guardian co-signer configured
// (see NetworkType.guardianServiceUrl) with the official provider resolver, so
// GuardianProviderFactory.createProvider() can find it. Networks without one
// (devnet/mainnet/testnet, which point at MultiversX's own extras-api with no
// guardian endpoints) are simply never registered here -- the Guardian
// feature stays honestly unavailable there instead of probing a URL that
// doesn't exist.
for (const network of networks) {
  if (network.guardianServiceUrl && network.guardianServiceId) {
    GuardianProvidersResolver.extendProviderInfoNetworkUrls({
      serviceId: network.guardianServiceId,
      network: { networkId: network.id, url: network.guardianServiceUrl }
    });
  }
}

// sdk-dapp tracks transaction completion via a real-time websocket push
// event, falling back to REST polling only while that websocket is still
// connecting or unreachable — once it reports "connected", sdk-dapp trusts
// it exclusively and stops polling. Custom local networks (chain simulators)
// can accept the websocket connection without ever actually pushing the
// completion event, which leaves every consumer of transaction status
// (toasts, our own collection-refetch logic, balance refreshes) stuck
// waiting forever even though the transaction genuinely succeeded on-chain.
// checkTransactionStatus() is the same idempotent REST check sdk-dapp's own
// polling path already uses (no-ops instantly if nothing is pending), so
// running it on our own fixed interval — independent of whatever sdk-dapp's
// internal websocket/polling toggle decides — is a safe, low-cost way to
// guarantee completion is always eventually detected regardless of a given
// network's websocket support.
const TRANSACTION_STATUS_POLL_INTERVAL_MS = 5000;

const providers: IFileProvider[] = [
  {
    name: 'PEM File',
    type: FileProviderEnum.PEM,
    iconUrl: `${window.location.origin}/favicon-32x32.png`,
    constructor: async (options?: IFileProviderOptions) =>
      new PemProvider(options)
  },
  {
    name: 'Keystore File',
    type: FileProviderEnum.KEYSTORE,
    iconUrl: `${window.location.origin}/favicon-32x32.png`,
    constructor: async (options?: IFileProviderOptions) =>
      new KeystoreProvider(options)
  },
  {
    name: 'Passkey',
    type: FileProviderEnum.PASSKEY,
    iconUrl: `${window.location.origin}/favicon-32x32.png`,
    constructor: async () => new PasskeyWalletProvider()
  }
];

async function start() {
  if (import.meta.env.VITE_APP_MSW === 'true') {
    // Dynamically import the module
    const { worker } = await import('./__mocks__/server');

    await worker.start({
      onUnhandledRequest: 'bypass'
    });
  }

  // getCurrentNetwork() reads the `network` redux slice synchronously via
  // store.getState() -- but that slice is persisted (reducers.ts, sessionStorage)
  // and redux-persist's rehydration from storage is asynchronous. Reading it
  // before rehydration finishes (e.g. right after an F5 while on ldevnet) gets
  // the reducer's plain initial-state default, not the persisted network, so
  // sdk-dapp's own store (bootstrapped below via initApp, entirely outside
  // App.tsx's <PersistGate> -- that only gates when React itself starts
  // rendering) ends up pointed at the wrong network's API. This app's own
  // UI still shows "LDevnet" correctly (networkSelector reads the same slice,
  // but only ever inside components that render after PersistGate opens), so
  // the split symptom is exactly this: real balance/account data comes back
  // empty/wrong while the network name displays fine, until a network switch
  // (which computes its config fresh, long after rehydration is long done)
  // forces sdk-dapp to re-point correctly. Waiting for the persistor's own
  // `bootstrapped` flag here guarantees getCurrentNetwork() always reads the
  // real, rehydrated network -- the same guarantee PersistGate gives React,
  // just applied to this pre-render bootstrap code too.
  await new Promise<void>((resolve) => {
    if (persistor.getState().bootstrapped) {
      resolve();
      return;
    }
    const unsubscribe = persistor.subscribe(() => {
      if (persistor.getState().bootstrapped) {
        unsubscribe();
        resolve();
      }
    });
  });

  const activeNetwork = getCurrentNetwork();
  const config = {
    storage: { getStorageCallback: () => sessionStorage },
    dAppConfig: {
      nativeAuth: true,
      network: {
        ...activeNetwork,
        walletAddress: activeNetwork.walletAddress
      },
      successfulToastLifetime: 5000,
      // xPortal QR login (see src/pages/Unlock/hooks/useWalletConnectLogin.ts).
      // walletConnectV2ProjectId is empty until a real WalletConnect Cloud
      // project ID is configured -- the hook checks for that itself and never
      // calls ProviderFactory.create({type: 'walletConnect'}) while empty, so
      // this config is inert (not a broken/throwing state) until then.
      providers: {
        walletConnect: {
          walletConnectV2ProjectId,
          walletConnectV2RelayAddress
        }
      }
    },
    customProviders: providers
  };

  initApp(config).then(async () => {
    // File-provider signing keys are intentionally memory-only. A persisted
    // SDK address is not a fresh unlock after loading a new document. Clear
    // only this tab's stale file session before rendering protected routes;
    // do not interfere with external/hardware provider reconnection.
    const accountProvider = getAccountProvider();
    const fileProvider = accountProvider.getProvider();
    const storedProviderType = loginInfoSelector(getState()).providerType;
    const isFileSession =
      storedProviderType === FileProviderEnum.PEM ||
      storedProviderType === FileProviderEnum.KEYSTORE ||
      storedProviderType === FileProviderEnum.PASSKEY ||
      (accountProvider.getType() === ProviderTypeEnum.none &&
        Boolean(store.getState().account.fileLogin));
    if (
      (fileProvider instanceof FileProvider && !fileProvider.isConnected()) ||
      isFileSession
    ) {
      await accountProvider.logout({ shouldBroadcastLogoutAcrossTabs: false });
      store.dispatch(logoutAction());
      await persistor.flush();
      // A tool modal's backgroundLocation is stored in history. Clear it
      // so the normal authenticated-route guard can route to Unlock.
      window.history.replaceState(null, '', window.location.href);
    }

    const container = document.getElementById('root');
    const root = createRoot(container as HTMLElement);
    root.render(<App />);

    setInterval(() => {
      // A dozen+ places across the app (Dashboard, Tokens, NFTs, IssueNft's
      // collection step, RegisterToken, Faucet...) trigger their own refetch
      // off useGetAccountInfo()'s websocketEvent changing, on the assumption
      // that's how they'll learn "a transaction just resolved". That's only
      // true when the real websocket delivers — checkTransactionStatus()
      // resolving a session via polling updates sdk-dapp's own toast/session
      // state correctly, but never touches websocketEvent itself, so none of
      // those refetches fire (new collections/tokens/NFTs stay invisible
      // until an unrelated manual reload happens to refetch everything).
      // Synthesizing the same {timestamp, message} update setWebsocketEvent
      // produces for a real message — only when a session actually left the
      // pending set, not on every tick — unblocks all of them generically
      // instead of patching each call site's trigger individually.
      const pendingBefore = Object.keys(
        pendingTransactionsSessionsSelector(getState())
      );

      checkTransactionStatus()
        .then(() => {
          const pendingAfter = Object.keys(
            pendingTransactionsSessionsSelector(getState())
          );
          const resolved = pendingBefore.some(
            (id) => !pendingAfter.includes(id)
          );

          if (resolved) {
            setWebsocketEvent('polled-transaction-status-update');
          }
        })
        .catch((error) =>
          console.error('Failed to poll transaction status', error)
        );
    }, TRANSACTION_STATUS_POLL_INTERVAL_MS);
  });
}

start();
