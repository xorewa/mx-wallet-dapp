import { useDispatch } from 'react-redux';
import { useSetNativeAuthInterceptors } from 'components/AxiosInterceptor/helpers';
import { networks } from 'config';
import { Message } from 'lib/sdkCore';
import {
  setNativeAuthConfig,
  refreshNativeAuthTokenLogin,
  getDefaultNativeAuthConfig,
  getStore,
  setAccountNonce,
  getAddress,
  registerWebsocketListener,
  websocketManager,
  useGetLoginInfo
} from 'lib/sdkDapp';
import { initializeNetwork } from 'lib/sdkDapp/sdkDapp.actions';
import { changeNetwork } from 'redux/slices';

export const useRefreshNativeAuthTokenForNetwork = () => {
  const dispatch = useDispatch();
  const { setNativeAuthTokenInterceptors } = useSetNativeAuthInterceptors();
  const { isLoggedIn } = useGetLoginInfo();

  return async ({
    apiAddress,
    networkId,
    signMessageCallback
  }: {
    networkId: string;
    apiAddress: string;
    signMessageCallback: (messageToSign: Message) => Promise<Message>;
  }) => {
    const foundNetwork = networks.find(({ id }) => id === networkId);

    if (!foundNetwork) {
      return;
    }

    // Single sdk-dapp network init for the switch. This is the ONLY
    // initializeNetwork call in the flow (previously NetworkSwitcher also called
    // it, causing a duplicate fetch + a race window). It re-points the sdk-dapp
    // store at the new chain (apiAddress, chainId, egldLabel) so all flows
    // (Issue/Send/Sign/Dashboard) target the new network. NOTE: initializeNetwork
    // resolves even if the network is unreachable (it falls back to merged
    // config), so it is not a reachability gate — it is the store re-point.
    try {
      await initializeNetwork({
        customNetworkConfig: {
          ...foundNetwork,
          walletAddress: foundNetwork.walletAddress
        }
      });
    } catch (error) {
      console.error('Could not initialize sdk-dapp network', error);
    }

    // sdk-dapp computes the nonce for the NEXT transaction as
    // max(freshlyFetchedNonce, cachedAccountNonce, highestTrackedSessionNonce + 1)
    // (see @multiversx/sdk-dapp's getLatestNonce) — a guard against reusing a
    // nonce that was just sent but isn't indexed yet. Neither the cached
    // account nonce nor the tracked-sessions slice is scoped per network, so
    // anything recorded while on one chain silently inflates the nonce used
    // on a totally different chain after switching (e.g. a real chain's
    // nonce 1 leaking onto a fresh local chain-simulator account whose real
    // nonce is 0, sent and stuck on-chain as a "probable higher nonce" gap).
    // clearCompletedTransactions() only drops sessions that are already
    // success/fail — a still-pending one (exactly what a stuck cross-chain
    // mismatch looks like) survives it forever, so it can't be used here.
    // Resetting both to 0 is always safe: refreshAccount() (called right
    // after this hook returns) immediately re-derives the real nonce via
    // Math.max against the freshly fetched account, so this only ever acts
    // as a floor, never a value that could override the true nonce.
    getStore().setState((state) => {
      state.transactions = {};
    });

    // setAccountNonce assumes state.account.accounts[address] already exists
    // (it writes straight into that entry), so it's only safe once logged in
    // — same gate the nativeAuth refresh below already relies on.
    if (isLoggedIn) {
      setAccountNonce(0);
    }

    // sdk-dapp's websocket (real-time tx-completion push, used by both its own
    // toast/tracking and our websocketEvent-driven refetches) is opened once
    // and never re-pointed on a network switch: initializeWebsocketConnection
    // only reconnects when its status is NOT_INITIALIZED and no instance is
    // already .active, which is never true here since the connection to the
    // OLD network is still alive — it just silently no-ops instead of
    // reconnecting to the new network's websocketUrl. Without this, a
    // transaction that genuinely succeeds on the new chain never gets its
    // completion event delivered, so the toast (and anything waiting on
    // websocketEvent, like collection-list refetches) stays stuck pending
    // until an unrelated page reload happens to pick up the real state.
    // Closing first forces the guard to see NOT_INITIALIZED again so the
    // re-register actually opens a fresh connection against the network
    // initializeNetwork() already re-pointed the store at, above.
    if (isLoggedIn) {
      const address = getAddress();
      if (address) {
        websocketManager.closeConnectionRef?.();
        await registerWebsocketListener(address);
      }
    }

    // Only after the sdk-dapp store is re-pointed do we switch wallet redux, so
    // getBaseURL()-driven endpoints (tokens/nfts/transactions/faucet) and the
    // sdk-dapp-driven balance/explorer never disagree about the active chain.
    // Previously redux switched FIRST, leaving sdk-dapp on the old chain while
    // redux pointed at the new one (the "ldevnet shows devnet balance" bug).
    dispatch(changeNetwork(foundNetwork));

    try {
      const nativeAuthConfig = getDefaultNativeAuthConfig({ apiAddress });
      setNativeAuthConfig(nativeAuthConfig);

      if (isLoggedIn) {
        const nativeAuthToken = await refreshNativeAuthTokenLogin({
          signMessageCallback: signMessageCallback,
          nativeAuthClientConfig: {
            apiAddress,
            // See FaucetContent.tsx for why this is required: the client's
            // default `origin` is window.location.hostname (no scheme/port),
            // which can never match a full-origin acceptedOrigins entry.
            origin: window.location.origin
          }
        });

        setNativeAuthTokenInterceptors(nativeAuthToken);
      }
    } catch (error) {
      console.error('Could not refresh nativeAuth token', error);
    }
  };
};
