const unitConfig = require('./jest.config.js');

module.exports = {
  preset: 'jest-puppeteer',
  roots: unitConfig.roots,
  modulePaths: unitConfig.modulePaths,
  moduleDirectories: unitConfig.moduleDirectories,
  moduleNameMapper: unitConfig.moduleNameMapper,
  moduleFileExtensions: unitConfig.moduleFileExtensions,
  transform: unitConfig.transform,
  transformIgnorePatterns: unitConfig.transformIgnorePatterns,
  testMatch: ['**/src/**/*.e2e.ts'],
  setupFilesAfterEnv: ['./src/setupPuppeteerTests.ts'],
  workerIdleMemoryLimit: '512MB',
  maxWorkers: process.env.HEADLESS === 'false' ? 1 : '50%'
};
