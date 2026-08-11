import { createListenerMiddleware } from '@reduxjs/toolkit';
import { RootApi } from './rootApi';
import { changeNetwork } from './slices/network';

// RootApi's own cache keys don't include the active network (most endpoints
// key purely on address, or take no arg at all) -- baseURL is only decided
// per-request via getBaseURL() at query time, not folded into the cache
// key. Switching networks WITHOUT a fresh login (same address, same RTK
// Query cache key, different actual chain) means a query already cached
// under the old network's response is served as-is instead of re-fetched --
// confirmed live: getTransactionsCount(address) kept returning a real
// devnet-api.multiversx.com value after switching to LDevnet with the same
// address, silently breaking every "how many more are there" computation
// downstream. Rather than hunting down and patching every existing (and
// future) network-oblivious endpoint's cache key individually, this listens
// for the one action that actually changes which network is active and
// drops the entire RTK Query cache at that moment -- the same fix RTK's own
// docs recommend for the equivalent login/logout identity-change problem.
export const listenerMiddleware = createListenerMiddleware();

listenerMiddleware.startListening({
  actionCreator: changeNetwork,
  effect: (_action, listenerApi) => {
    listenerApi.dispatch(RootApi.util.resetApiState());
  }
});
