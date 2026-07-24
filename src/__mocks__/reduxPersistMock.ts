/**
 * Mock for redux-persist (import.meta not supported in Jest CJS)
 */
export const persistStore = (store: any) => store;
export const persistReducer = (_config: any, reducer: any) => reducer;
export const persistGate: any = ({ children }: any) => children;
export const FLUSH = 'FLUSH';
export const REHYDRATE = 'REHYDRATE';
export const PAUSE = 'PAUSE';
export const PERSIST = 'PERSIST';
export const PURGE = 'PURGE';
export const REGISTER = 'REGISTER';
export const PersistGate = ({ children }: any) => children;
export default {
  getItem: jest.fn(() => null),
  setItem: jest.fn(),
  removeItem: jest.fn()
};
