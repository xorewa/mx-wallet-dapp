// Jest (unlike Vite) doesn't understand the `?url` import-suffix convention
// used to get a bundled asset's resolved URL (see patchBlsWasmFetch.ts). The
// binding this maps to is only ever read inside a `typeof window !==
// 'undefined'` guard, so in Jest's Node-environment tests it's never
// actually used -- this mock exists purely to satisfy module resolution,
// not to stand in for real behavior.
export default '';
