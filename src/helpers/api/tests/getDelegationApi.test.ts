
import { getDelegationApi } from '../getDelegationApi';

// Mock getCurrentNetwork
jest.mock('../getCurrentNetwork', () => ({
  getCurrentNetwork: () => ({
    apiAddress: 'https://devnet-api.multiversx.com',
    extrasApi: 'https://devnet-extras-api.multiversx.com',
    delegationApi: 'https://devnet-delegation-api.multiversx.com',
    walletAddress: 'https://devnet-wallet.multiversx.com'
  })
}));

describe('getDelegationApi', () => {
  it('returns delegation API URL', () => {
    const result = getDelegationApi();
    expect(result).toBe('https://devnet-delegation-api.multiversx.com');
  });

  it('returns a valid URL', () => {
    const result = getDelegationApi();
    expect(result).toMatch(/^https:\/\//);
  });

  it('returns delegation-api in the URL', () => {
    const result = getDelegationApi();
    expect(result).toContain('delegation-api');
  });
});
