import { useEffect, useRef, useState } from 'react';
import { walletConnectV2ProjectId } from 'config';
import {
  type DappProvider,
  ProviderFactory,
  ProviderTypeEnum,
  WalletConnectEventsEnum,
  WalletConnectStateManager
} from 'lib/sdkDapp';

export type WalletConnectQrState =
  | 'unconfigured'
  | 'connecting'
  | 'qr'
  | 'expired'
  | 'error';

// The WalletConnect v2 pairing URI (`wc:<topic>@2?...`) carries its own
// `expiryTimestamp` (seconds since epoch) as a query param -- sdk-dapp
// exposes no separate "QR expired" event (WalletConnectEventsEnum is only
// CLOSE/DATA_UPDATE/UI_DISCONNECTED), so expiry is derived from the URI
// itself rather than a guessed TTL.
const getExpiryMsFromUri = (uri: string): number | null => {
  try {
    const query = uri.split('?')[1];
    const params = new URLSearchParams(query);
    const expiryTimestamp = params.get('expiryTimestamp');
    if (!expiryTimestamp) {
      return null;
    }
    const expiryMs = Number(expiryTimestamp) * 1000;
    return Number.isFinite(expiryMs) ? expiryMs : null;
  } catch {
    return null;
  }
};

export const useWalletConnectLogin = (onLoginSuccess: () => void) => {
  const anchorRef = useRef<HTMLDivElement>(null);
  const providerRef = useRef<DappProvider | null>(null);
  const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const generationRef = useRef(0);

  const [state, setState] = useState<WalletConnectQrState>(
    walletConnectV2ProjectId ? 'connecting' : 'unconfigured'
  );
  const [error, setError] = useState<string | null>(null);

  const clearExpiryTimer = () => {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }
  };

  const teardownProvider = () => {
    clearExpiryTimer();
    try {
      providerRef.current?.cancelLogin();
    } catch {
      // Best-effort: the connection may already be closed/expired.
    }
    providerRef.current = null;
  };

  const start = async () => {
    if (!walletConnectV2ProjectId || !anchorRef.current) {
      return;
    }

    const generation = ++generationRef.current;
    teardownProvider();
    setError(null);
    setState('connecting');

    try {
      const provider = await ProviderFactory.create({
        type: ProviderTypeEnum.walletConnect,
        anchor: anchorRef.current
      });

      if (generation !== generationRef.current) {
        return; // Superseded by a newer start() call (e.g. user hit Refresh).
      }

      providerRef.current = provider;

      // init() is what actually generates the pairing URI and mounts the
      // real <mvx-wallet-connect> QR element into our anchor div -- login()
      // below is a separate, longer-lived promise that only resolves once
      // the user approves in xPortal.
      await provider.init();

      if (generation !== generationRef.current || !mountedRef.current) {
        return;
      }

      // WalletConnectStateManager's event bus is only created as a side
      // effect of provider.init() above (via its internal
      // initWalletConnectManager() -> WalletConnectStateManager.init()) --
      // subscribing any earlier throws "eventBus is not initialized"
      // synchronously, which previously crashed this whole component with
      // no error boundary to catch it.
      try {
        WalletConnectStateManager.getInstance().subscribeToEventBus(
          WalletConnectEventsEnum.UI_DISCONNECTED,
          () => {
            if (generation === generationRef.current && mountedRef.current) {
              setState('expired');
            }
          }
        );
      } catch {
        // Best-effort: absence of this signal only means UI_DISCONNECTED
        // (e.g. closing xPortal's own connect screen) won't be reflected
        // here -- expiry via the URI timer and login()'s own
        // resolve/reject still work.
      }

      const { wcURI } =
        WalletConnectStateManager.getInstance().walletConnectData;

      if (wcURI) {
        setState('qr');
        const expiryMs = getExpiryMsFromUri(wcURI);
        if (expiryMs) {
          const delay = expiryMs - Date.now();
          if (delay > 0) {
            expiryTimerRef.current = setTimeout(() => {
              if (generation === generationRef.current && mountedRef.current) {
                setState('expired');
              }
            }, delay);
          } else {
            setState('expired');
            return;
          }
        }
      } else {
        setState('connecting');
      }

      const result = await provider.login();

      if (generation !== generationRef.current || !mountedRef.current) {
        return;
      }

      clearExpiryTimer();

      if (result) {
        onLoginSuccess();
      }
    } catch (e) {
      if (generation !== generationRef.current || !mountedRef.current) {
        return;
      }
      setState('error');
      setError(e instanceof Error ? e.message : 'Connection failed');
    }
  };

  const refresh = () => {
    start();
  };

  useEffect(() => {
    mountedRef.current = true;
    start();

    return () => {
      mountedRef.current = false;
      generationRef.current++;
      teardownProvider();
    };
    // Only ever start once per mount -- refresh()/retry re-runs it manually.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { anchorRef, state, error, refresh };
};
