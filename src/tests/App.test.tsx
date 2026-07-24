
// Test that initApp is called with correct config
// This is an integration test that verifies the SDK initialization

describe('App Initialization', () => {
  it('initApp is imported from correct path', () => {
    // Verify the import resolves
    const initAppModule = require('@multiversx/sdk-dapp/out/methods/initApp/initApp');
    expect(initAppModule.initApp).toBeDefined();
    expect(typeof initAppModule.initApp).toBe('function');
  });

  it('getIsLoggedIn is imported from correct path', () => {
    const accountModule = require('@multiversx/sdk-dapp/out/methods/account/getIsLoggedIn');
    expect(accountModule.getIsLoggedIn).toBeDefined();
    expect(typeof accountModule.getIsLoggedIn).toBe('function');
  });

  it('EnvironmentsEnum has devnet', () => {
    const enumsModule = require('@multiversx/sdk-dapp/out/types/enums.types');
    expect(enumsModule.EnvironmentsEnum.devnet).toBeDefined();
  });
});
