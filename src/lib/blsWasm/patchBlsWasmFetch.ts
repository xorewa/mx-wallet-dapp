import blsWasmUrl from '@multiversx/sdk-bls-wasm/bls_c.wasm?url';

// @multiversx/sdk-bls-wasm's browser code path (bls.js's `exports.init`, and
// the Emscripten glue in bls_c.js it requires) fetches its wasm binary via a
// hardcoded page-relative `fetch('./bls_c.wasm')` / `fetch('bls_c.wasm')`.
// That resolves against the current document location, not the package's
// real (hashed) asset URL Vite emits, so it 404s under any bundler and the
// Emscripten runtime aborts. sdk-core patches `fetch` the same way for
// Node.js (see BLS.patchFetchForNodeWasmLoading in validatorKeys.js) but has
// no browser equivalent, so we install one here, redirecting only requests
// for this specific file to the URL Vite actually resolved it to.
let patched = false;

export const patchBlsWasmFetch = () => {
  // Browser-only concern -- BLS.loadBLSModule() only reaches this code path
  // at all when @multiversx/sdk-bls-wasm's `isNodeJs` check is false (i.e.
  // `window` exists), so this is always a no-op, not a behavior change, in
  // any real Node context (SSR, or a Jest test forced to `@jest-environment
  // node` to exercise the real fs-based BLS loading path instead).
  if (typeof window === 'undefined') {
    return;
  }

  if (patched) {
    return;
  }
  patched = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
        ? input.href
        : input.url;

    if (url.endsWith('bls_c.wasm')) {
      return originalFetch(blsWasmUrl, init);
    }

    return originalFetch(input, init);
  }) as typeof window.fetch;
};
