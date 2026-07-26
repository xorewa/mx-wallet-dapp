import { useState } from 'react';

/**
 * Local `useAddressScreens` — v5-native replacement for the v4 hook (removed in
 * sdk-dapp v5). Pure pagination + address-selection state for the keystore/PEM HD
 * address-selection screen; no sdk dependencies. Page size matches v4's
 * `defaultAddressesPerPage`.
 */

export interface SelectedAddress {
  address: string;
  index: number;
}

const DEFAULT_ADDRESSES_PER_PAGE = 10;

export const useAddressScreens = () => {
  const [accounts, setAccounts] = useState<string[]>([]);
  const [showAddressList, setShowAddressList] = useState(false);
  const [startIndex, setStartIndex] = useState(0);
  const [selectedAddress, setSelectedAddress] =
    useState<SelectedAddress | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const defaultAddressesPerPage = DEFAULT_ADDRESSES_PER_PAGE;

  const onGoToNextPage = () =>
    setStartIndex((index) => index + defaultAddressesPerPage);

  const onGoToPrevPage = () =>
    setStartIndex((index) => Math.max(0, index - defaultAddressesPerPage));

  const onGoToSpecificPage = (page: number) =>
    setStartIndex(Math.max(0, page) * defaultAddressesPerPage);

  const onSelectAddress = (newSelectedAddress: SelectedAddress | null) =>
    setSelectedAddress(newSelectedAddress);

  return {
    accounts,
    setAccounts,
    showAddressList,
    setShowAddressList,
    startIndex,
    selectedAddress,
    error,
    setError,
    isLoading,
    setIsLoading,
    defaultAddressesPerPage,
    onGoToNextPage,
    onGoToPrevPage,
    onGoToSpecificPage,
    onSelectAddress
  };
};
