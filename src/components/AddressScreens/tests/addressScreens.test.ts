import { getAddressPageBounds } from '../helpers/getAddressPageBounds';

describe('getAddressPageBounds', () => {
  it('returns the visible derivation range for the first page', () => {
    expect(
      getAddressPageBounds({
        pageIndex: 0,
        addressesPerPage: 10,
        accountsLength: 10
      })
    ).toEqual({ first: 1, last: 10 });
  });

  it('returns the visible derivation range for later pages', () => {
    expect(
      getAddressPageBounds({
        pageIndex: 3,
        addressesPerPage: 10,
        accountsLength: 10
      })
    ).toEqual({ first: 31, last: 40 });
  });
});
