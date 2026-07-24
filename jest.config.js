module.exports = {
  roots: ['<rootDir>/src'],
  collectCoverageFrom: ['src/**/tests/*.{test.ts,test.tsx,spec.tsx,spec.ts}'],
  coveragePathIgnorePatterns: [],
  setupFilesAfterEnv: ['./src/setupTests.ts'],
  testEnvironment: 'jsdom',
  modulePaths: ['<rootDir>/src'],
  transform: {
    '^.+\\.(ts|js|tsx|jsx)$': [
      'jest-chain-transform',
      {
        transformers: ['@swc/jest']
      }
    ]
  },
  transformIgnorePatterns: ['node_modules/(^.+\\\\.(ts|js)$)'],
  testMatch: ['**/src/**/?(*.)+(spec|test|bgTest).ts?(x)'],
  moduleNameMapper: {
    '\\.(css|sass|scss)$': 'identity-obj-proxy',
    // Mock @multiversx/sdk-dapp deep imports for unit tests
    // (the package ships .mjs/.cjs which Jest can't resolve natively)
    '@multiversx/sdk-dapp/out/(.*)': '<rootDir>/src/__mocks__/sdkDappMock.ts',
    '@multiversx/sdk-js-web-wallet-io/out/(.*)': '<rootDir>/src/__mocks__/webWalletIoMock.ts',
    '@multiversx/sdk-metamask-provider': '<rootDir>/src/__mocks__/providerMock.ts',
    '@multiversx/sdk-passkey-provider': '<rootDir>/src/__mocks__/providerMock.ts',
    // Mock react-qr-code (no jsdom implementation)
    'react-qr-code': '<rootDir>/src/__mocks__/qrCodeMock.tsx',
    // Mock redux-persist to avoid import.meta issues
    'redux-persist': '<rootDir>/src/__mocks__/reduxPersistMock.ts',
    'redux-persist/lib/storage': '<rootDir>/src/__mocks__/reduxPersistMock.ts',
    'redux-persist/integration/react': '<rootDir>/src/__mocks__/reduxPersistMock.ts',
    // Mock redux store to avoid import.meta + RTK Query init issues
    '^redux/store$': '<rootDir>/src/__mocks__/reduxStoreMock.ts',
    // Mock Faucet page (uses import.meta.env which is unsupported in Jest CJS)
    '^pages/Faucet$': '<rootDir>/src/__mocks__/faucetPageMock.tsx',
    '^pages/Faucet/(.*)': '<rootDir>/src/__mocks__/faucetPageMock.tsx'
  },
  moduleFileExtensions: [
    // Place tsx and ts to beginning as suggestion from Jest team
    // https://jestjs.io/docs/configuration#modulefileextensions-arraystring
    'tsx',
    'ts',
    'web.js',
    'js',
    'web.ts',
    'web.tsx',
    'json',
    'node'
  ],
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname'
  ],
  moduleDirectories: ['node_modules', 'src'],
  bail: 0, // Run all tests even if some fail
  workerIdleMemoryLimit: '512MB', // Memory used per worker. Required to prevent memory leaks
  maxWorkers: '50%', // Maximum tests ran in parallel. Required to prevent CPU usage at 100%
  resetMocks: false
};
