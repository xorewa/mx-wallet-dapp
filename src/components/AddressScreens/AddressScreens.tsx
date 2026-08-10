import { useEffect, useState, useCallback } from 'react';
import { MvxAddressTable } from '@multiversx/sdk-dapp-ui/react';
import type {
  IndexedAccountType,
  IAddressTableData
} from '@multiversx/sdk-dapp-ui/types/types/address-table.types';
import { type MvxAddressTable as MvxAddressTablePropsType } from '@multiversx/sdk-dapp-ui/web-components/mvx-address-table';
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { getAccountsUsdValues } from './helpers/getAccountsUsdValues';
import { getAddressPageBounds } from './helpers/getAddressPageBounds';
import type { AccessWalletType } from '../../providers/Keystore/accessWallet';
import { getKeystoreAddresses } from '../../providers/Keystore/getKeystoreAddresses';

export interface AddressScreensPropsType
  extends Partial<MvxAddressTablePropsType> {
  kdContent: AccessWalletType['kdContent'];
  accessPassVal: string;
  addressesPerPage?: number;
  onConfirmSelectedAddress: (account: IndexedAccountType) => void;
  onPageChange?: (pageIndex: number) => void;
}

const DEFAULT_ADDRESSES_PER_PAGE = 10;

export const AddressScreens = ({
  kdContent,
  accessPassVal,
  addressesPerPage = DEFAULT_ADDRESSES_PER_PAGE,
  onPageChange,
  onConfirmSelectedAddress,
  className
}: AddressScreensPropsType) => {
  const [accounts, setAccounts] = useState<IndexedAccountType[]>([]);
  const [startIndex, setStartIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number>();
  const [isLoading, setIsLoading] = useState(false);

  const loadAccounts = useCallback(() => {
    let cancelled = false;
    setIsLoading(true);

    try {
      const derived = getKeystoreAddresses({
        kdContent,
        accessPassVal,
        index: startIndex,
        count: addressesPerPage
      });

      setAccounts(
        derived.map((item, idx) => ({
          address: item.address,
          balance: '',
          index: startIndex * addressesPerPage + idx
        }))
      );
      setIsLoading(false);
      // Default to the first account on whatever page just loaded, rather
      // than leaving the list with nothing selected -- the user can still
      // pick a different one via handleSelectAccount, this just removes the
      // extra click most people don't need.
      setSelectedIndex(
        derived.length > 0 ? startIndex * addressesPerPage : undefined
      );

      getAccountsUsdValues(derived.map((item) => item.address)).then(
        (usdValues) => {
          if (cancelled) {
            return;
          }

          setAccounts((current) =>
            current.map((account) => ({
              ...account,
              balance: usdValues[account.address]?.balance ?? account.balance,
              usdValue: usdValues[account.address]?.usdValue
            }))
          );
        }
      );
    } catch (e) {
      setAccounts([]);
      setIsLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [kdContent, accessPassVal, startIndex, addressesPerPage]);

  useEffect(() => {
    // loadAccounts() sets selectedIndex itself once it knows whether this
    // page actually has accounts to default to -- an unconditional reset
    // here would run after it (same synchronous batch) and win, undoing
    // that default on every load.
    return loadAccounts();
  }, [loadAccounts, startIndex]);

  const handleAccessWallet = useCallback(() => {
    // selectedIndex is the account's global derivation index (set by the web
    // component from accountDerivation.index, not a page-local array
    // position) — must be looked up by that field, not used as an array index,
    // or selection breaks on every page after the first.
    const selectedAccount = accounts.find(
      (account) => account.index === selectedIndex
    );

    if (!selectedAccount) return;

    onConfirmSelectedAddress(selectedAccount);
  }, [selectedIndex, accounts, onConfirmSelectedAddress]);

  const handleSelectAccount = useCallback((event: CustomEvent) => {
    const idx = event.detail;

    if (typeof idx === 'number') {
      setSelectedIndex(idx);
    }
  }, []);

  const handlePageChange = useCallback(
    (event: CustomEvent) => {
      // The web component emits a 1-based page NUMBER here, but expects
      // accountScreenData.startIndex (below) to be the absolute address
      // OFFSET — conflating the two caused both the off-by-one-page jump and
      // the component's own same-page click guard silently swallowing clicks.
      const pageNumber = event.detail;

      if (typeof pageNumber === 'number') {
        const pageIndex = pageNumber - 1;
        setStartIndex(pageIndex);
        // No manual reset here -- the startIndex change re-runs loadAccounts
        // (via the effect above), which sets selectedIndex to the new
        // page's first account once it loads.
        onPageChange?.(pageIndex);
      }
    },
    [onPageChange]
  );

  const accountScreenData: IAddressTableData = {
    accounts,
    startIndex: startIndex * addressesPerPage,
    addressesPerPage,
    isLoading
  };
  const { first, last } = getAddressPageBounds({
    pageIndex: startIndex,
    addressesPerPage,
    accountsLength: accounts.length
  });

  return (
    <>
      {accounts.length > 0 && (
        <p
          className='mb-3 text-sm text-neutral-500'
          data-testid={DataTestIdsEnum.drwaAddressPageInfo}
        >
          Showing derived addresses {first}-{last}. Use pagination to inspect
          more addresses from this wallet file.
        </p>
      )}
      <MvxAddressTable
        className={className}
        selectedIndex={selectedIndex}
        accountScreenData={accountScreenData}
        onAccessWallet={handleAccessWallet}
        onSelectAccount={handleSelectAccount}
        onPageChange={handlePageChange}
      />
    </>
  );
};
