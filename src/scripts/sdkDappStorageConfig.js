// DEFERRED / NO-OP (sdk-dapp v5): this script is a v4-era hack that patched
// `node_modules/@multiversx/sdk-dapp/__chunks__` build output to flip redux-persist
// storage between localStorage and sessionStorage. It no longer applies because:
//   1. `@multiversx/sdk-dapp` is now the linked v5 fork (file:../mx-sdk-dapp), whose
//      build output lives at `out/__chunks__` (not the v4 `__chunks__` path).
//   2. Patching a linked workspace's `node_modules` copy does not affect the real
//      dependency and is overwritten on reinstall — the wrong layer entirely.
//   3. The wallet's `.env` sets VITE_APP_PERSIST="localStorage", which is already the
//      v5 default (`persistConfig.persistReducersStorageType` in the fork source).
// If a non-default storage type is ever needed, set it in the v5 fork source
// (`src/constants/storage.constants.ts`), not by patching build output. Logging and
// exiting 0 so `yarn build` proceeds.
console.log(
  'sdkDappStorageConfig: no-op (v5 fork controls persistReducersStorageType in source; VITE_APP_PERSIST=localStorage is the v5 default)'
);
