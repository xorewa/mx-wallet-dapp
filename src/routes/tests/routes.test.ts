
import { RouteNamesEnum } from 'localConstants/routes/routeNames.enums';

describe('Route Configuration', () => {
  it('defines all expected routes', () => {
    expect(RouteNamesEnum.home).toBe('/');
    expect(RouteNamesEnum.dashboard).toBe('/dashboard');
    expect(RouteNamesEnum.unlock).toBe('/unlock');
    expect(RouteNamesEnum.send).toBe('/send');
    expect(RouteNamesEnum.sign).toBe('/sign');
    expect(RouteNamesEnum.signMessage).toBe('/sign-message');
  });

  it('defines new Phase 4-6 routes', () => {
    expect(RouteNamesEnum.receive).toBe('/receive');
    expect(RouteNamesEnum.transactions).toBe('/transactions');
    expect(RouteNamesEnum.tokens).toBe('/tokens');
    expect(RouteNamesEnum.buy).toBe('/buy');
  });

  it('defines Phase 6 routes (swap, staking, guardian)', () => {
    expect(RouteNamesEnum.swap).toBe('/swap');
    expect(RouteNamesEnum.stake).toBe('/stake');
    expect(RouteNamesEnum.staking).toBe('/staking');
    expect(RouteNamesEnum.stakingProvider).toBe('/staking-provider/:provider');
    expect(RouteNamesEnum.guardian).toBe('/guardian');
  });

  it('all route paths start with /', () => {
    Object.values(RouteNamesEnum).forEach((path) => {
      expect(path.startsWith('/')).toBe(true);
    });
  });

  it('has no duplicate route paths', () => {
    const paths = Object.values(RouteNamesEnum);
    const unique = new Set(paths);
    expect(unique.size).toBe(paths.length);
  });
});
