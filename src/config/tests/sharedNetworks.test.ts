
import { sharedNetorks } from '../sharedNetworks';

describe('Network Configuration', () => {
  it('has 4 networks configured', () => {
    expect(sharedNetorks).toHaveLength(4);
  });

  it('devnet points to correct API', () => {
    const devnet = sharedNetorks.find(n => n.id === 'devnet');
    expect(devnet).toBeDefined();
    expect(devnet!.apiAddress).toBe('https://devnet-api.multiversx.com');
    expect(devnet!.walletAddress).toBe('https://devnet-wallet.multiversx.com');
  });

  it('all networks have delegationApi configured', () => {
    sharedNetorks.forEach(network => {
      if (network.id !== 'sovereign') {
        expect(network.delegationApi).toBeDefined();
        expect(network.delegationApi).toContain('delegation-api');
      }
    });
  });

  it('all networks have required fields', () => {
    sharedNetorks.forEach(network => {
      expect(network.id).toBeDefined();
      expect(network.name).toBeDefined();
      expect(network.apiAddress).toBeDefined();
      expect(network.walletAddress).toBeDefined();
      expect(network.extrasApi).toBeDefined();
    });
  });

  it('sovereign network has faucet enabled', () => {
    const sovereign = sharedNetorks.find(n => n.id === 'sovereign');
    expect(sovereign).toBeDefined();
    expect(sovereign!.faucet).toBe(true);
  });

  it('no network points to localhost for production envs', () => {
    sharedNetorks.forEach(network => {
      if (network.id !== 'sovereign') {
        expect(network.apiAddress).not.toContain('localhost');
        expect(network.extrasApi).not.toContain('localhost');
      }
    });
  });
});
