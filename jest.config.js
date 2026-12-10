module.exports = {
  roots: ['<rootDir>/src'],
  // Standard-token transfer, signing and validator compatibility logic.
  // Production UI/browser flows are verified separately by CI's offline browser suites.
  collectCoverageFrom: [
    'src/hooks/useSendTransactions/**/*.{ts,tsx}',
    'src/hooks/useSignWithRedirect/**/*.{ts,tsx}',
    'src/pages/Send/hooks/useSendForm.ts',
    'src/pages/Send/helpers/getDrwaSendState.ts',
    'src/hooks/useDrwaTokenCheck/useDrwaTokenCheck.ts',
    'src/utils/tokens/getSelectedTokenBalance.ts',
    'src/pages/SignMessage/helpers/signaturePayload.ts',
    'src/lib/sdkCoreValidators/index.ts',
    'src/pages/MultiSig/**/*.{ts,tsx}',
    'src/hooks/useAccountAssetPages/useAccountAssetPages.ts',
    'src/pages/Dashboard/widgets/Transactions/hooks/useGetTransactions.ts',
    'src/pages/NFTs/NftDetails.tsx',
    'src/pages/IssueNft/helpers/collectionIssuance.ts',
    'src/pages/IssueNft/hooks/useIssueNftForm.ts',
    'src/pages/Faucet/Faucet.tsx',
    'src/providers/Passkey/PasskeyWalletProvider.ts',
    'src/pages/Unlock/components/AdvancedOptionsGrid/AdvancedOptionsGrid.tsx',
    'src/pages/Swap/swapQuote.ts',
    'src/pages/Swap/NativeSwapForm.tsx',
    'src/pages/Swap/Swap.tsx',
    'src/pages/Guardian/Guardian.tsx',
    'src/pages/SetGuardian/SetGuardian.tsx',
    'src/providers/guardianSigning.ts',
    'src/pages/Stake/stakePosition.ts',
    'src/pages/Stake/StakePositions.tsx',
    'src/pages/ValidatorDashboard/helpers/validatorKeyActions.ts',
    'src/pages/ValidatorDashboard/components/ValidatorKeyManagement.tsx',
    'src/pages/StakingProvider/helpers/providerActions.ts',
    'src/pages/StakingProvider/components/ProviderManagement.tsx',
    '!**/tests/**',
    '!**/*.test.ts',
    '!**/*.spec.ts'
  ],
  coverageProvider: 'v8',
  coverageThreshold: {
    global: { statements: 91, branches: 91, functions: 91, lines: 91 }
  },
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
    // Vite-only `?url` asset-import syntax (see src/lib/blsWasm/patchBlsWasmFetch.ts)
    // -- Jest doesn't understand it natively, this just satisfies module
    // resolution for the (browser-only, unused-in-Node) binding.
    '\\.wasm\\?url$': '<rootDir>/src/__mocks__/viteAssetUrl.ts'
  },
  moduleFileExtensions: [
    // Place tsx and ts to beginning as suggestion from Jest team
    // https://jestjs.io/docs/configuration#modulefileextensions-arraystring
    'tsx',
    'ts',
    'web.js',
    'js',
    'jsx',
    'cjs',
    'mjs',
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
  bail: 1,
  workerIdleMemoryLimit: '512MB', // Memory used per worker. Required to prevent memory leaks
  maxWorkers: '50%', // Maximum tests ran in parallel. Required to prevent CPU usage at 100%
  resetMocks: false
};
