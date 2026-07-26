import './styles/globals.css';
import { initApp } from '@multiversx/sdk-dapp/out/methods/initApp/initApp';
import type { InitAppType } from '@multiversx/sdk-dapp/out/methods/initApp/initApp.types';
import { EnvironmentsEnum } from '@multiversx/sdk-dapp/out/types/enums.types';
import { createRoot } from 'react-dom/client';
import { walletConnectV2ProjectId, apiTimeout } from 'config';
import { fileLoginCustomProvider } from 'helpers/app/fileLoginProvider';
import { App } from './App';
import 'utils/adapter/gatewayAdapter';

async function start() {
  if (import.meta.env.VITE_APP_MSW === 'true') {
    // Dynamically import the module
    const { worker } = await import('./__mocks__/server');

    await worker.start({
      onUnhandledRequest: 'bypass'
    });
  }

  const config: InitAppType = {
    storage: { getStorageCallback: () => window.localStorage },
    dAppConfig: {
      // Target MultiversX devnet (NewArc sdk v5/v15). Fork/Dharitri wiring is a later phase.
      environment: EnvironmentsEnum.devnet,
      nativeAuth: {
        expirySeconds: 86400,
        tokenExpirationToastWarningSeconds: 300
      },
      network: {
        apiTimeout: String(apiTimeout)
      },
      providers: {
        walletConnect: {
          walletConnectV2ProjectId
        }
      }
    },
    // Keystore/PEM (file) login, wired as a v5 custom IProvider (M2.3).
    customProviders: [fileLoginCustomProvider]
  };

  await initApp(config);

  const container = document.getElementById('root');
  const root = createRoot(container as HTMLElement);
  root.render((<App />) as any);
}

start();
