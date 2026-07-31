import './styles/globals.css';
import { createRoot } from 'react-dom/client';
import { checkTransactionStatus, initApp } from 'lib/sdkDapp';
import { FileProviderEnum, IFileProvider, IFileProviderOptions } from 'types';
import { getCurrentNetwork } from 'utils/api/getCurrentNetwork';
import { App } from './App';
import 'utils/adapter/gatewayAdapter';
import { KeystoreProvider } from './providers/Keystore/KeystoreProvider';
import { PemProvider } from './providers/Pem/PemProvider';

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
  }
];

const activeNetwork = getCurrentNetwork();
const config = {
  storage: { getStorageCallback: () => sessionStorage },
  dAppConfig: {
    nativeAuth: true,
    network: {
      ...activeNetwork,
      walletAddress: activeNetwork.walletAddress
    },
    successfulToastLifetime: 5000
  },
  customProviders: providers
};

async function start() {
  if (import.meta.env.VITE_APP_MSW === 'true') {
    // Dynamically import the module
    const { worker } = await import('./__mocks__/server');

    await worker.start({
      onUnhandledRequest: 'bypass'
    });
  }

  initApp(config).then(() => {
    const container = document.getElementById('root');
    const root = createRoot(container as HTMLElement);
    root.render(<App />);

    setInterval(() => {
      checkTransactionStatus().catch((error) =>
        console.error('Failed to poll transaction status', error)
      );
    }, TRANSACTION_STATUS_POLL_INTERVAL_MS);
  });
}

start();
