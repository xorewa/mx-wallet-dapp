export const getAddressPageBounds = ({
  pageIndex,
  addressesPerPage,
  accountsLength
}: {
  pageIndex: number;
  addressesPerPage: number;
  accountsLength: number;
}) => {
  const first = pageIndex * addressesPerPage + 1;
  const last = pageIndex * addressesPerPage + accountsLength;

  return { first, last };
};
