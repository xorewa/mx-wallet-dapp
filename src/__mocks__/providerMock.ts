/**
 * Mock for @multiversx/sdk-metamask-provider and @multiversx/sdk-passkey-provider
 */
export const MetamaskProvider = {
  isMetamaskInstalled: () => false,
  getInstance: () => ({
    init: jest.fn().mockResolvedValue(true),
    login: jest.fn().mockResolvedValue({ address: 'erd1mock' }),
    logout: jest.fn().mockResolvedValue(true),
    getAddress: jest.fn().mockResolvedValue('erd1mock'),
    isInitialized: () => true,
    isConnected: () => true,
    signTransaction: jest.fn(),
    signMessage: jest.fn()
  })
};

export const PasskeyProvider = {
  getInstance: () => ({
    init: jest.fn().mockResolvedValue(true),
    login: jest.fn().mockResolvedValue({ address: 'erd1mock' }),
    logout: jest.fn().mockResolvedValue(true),
    getAddress: jest.fn().mockResolvedValue('erd1mock'),
    setPasskeyServiceUrl: jest.fn(),
    isInitialized: () => true,
    isConnected: jest.fn().mockResolvedValue(true),
    signTransaction: jest.fn(),
    signMessage: jest.fn(),
    createAccount: jest.fn().mockResolvedValue({ address: 'erd1mock' })
  })
};
