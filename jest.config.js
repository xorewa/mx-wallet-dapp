module.exports = {
  roots: ['<rootDir>/src'],
  collectCoverageFrom: ['src/**/tests/*.{test.ts,test.tsx,spec.tsx,spec.ts}'],
  coveragePathIgnorePatterns: [],
  setupFilesAfterEnv: ['./src/setupTests.ts'],
  testEnvironment: 'jsdom',
  modulePaths: ['<rootDir>/src'],
  transform: {
    '^.+\\.(ts|js|tsx|jsx|mjs|cjs)$': [
      'jest-chain-transform',
      {
        transformers: ['@swc/jest']
      }
    ]
  },
  transformIgnorePatterns: [],
  testMatch: ['**/src/**/?(*.)+(spec|test|bgTest).ts?(x)'],
  moduleNameMapper: {
    '\\.(css|sass|scss)$': 'identity-obj-proxy',
    // walletconnect pins an older nested @noble/hashes without newer subpaths;
    // resolve all @noble/hashes/* subpaths to the hoisted top-level install (jest exports-map workaround).
    '^@noble/hashes/(.*)$': '<rootDir>/node_modules/@noble/hashes/$1'
  },
  moduleFileExtensions: [
    // Place tsx and ts to beginning as suggestion from Jest team
    // https://jestjs.io/docs/configuration#modulefileextensions-arraystring
    'tsx',
    'ts',
    'web.js',
    'mjs',
    'cjs',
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
  bail: 1,
  workerIdleMemoryLimit: '512MB', // Memory used per worker. Required to prevent memory leaks
  maxWorkers: '50%', // Maximum tests ran in parallel. Required to prevent CPU usage at 100%
  resetMocks: false
};
