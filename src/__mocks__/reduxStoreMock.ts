/**
 * Mock for redux/store — avoids import.meta + RTK Query initialization issues in Jest
 */
export const store = {
  getState: () => ({
    networkSlice: {
      activeNetwork: {
        apiAddress: 'https://devnet-api.multiversx.com',
        walletAddress: 'https://devnet-wallet.multiversx.com',
        extrasApi: 'https://devnet-extras-api.multiversx.com',
        delegationApi: 'https://devnet-delegation-api.multiversx.com'
      }
    },
    accountSlice: { address: 'erd1testaddress123456789' },
    hookSlice: { type: null }
  }),
  dispatch: jest.fn(),
  subscribe: jest.fn(),
  replaceReducer: jest.fn()
};

export const persistor = {
  dispatch: jest.fn(),
  getState: () => ({}),
  subscribe: jest.fn()
};

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
