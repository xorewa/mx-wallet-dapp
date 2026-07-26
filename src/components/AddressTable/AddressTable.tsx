import classNames from 'classnames';
import { Button } from 'components';
import { Trim } from 'components/sdkDapp.components';
import { SelectedAddress } from 'hooks';
import { WithClassnameType } from 'types';

/**
 * Local `AddressTable` — v5-native replacement for the v4 component (removed in
 * sdk-dapp v5; the v5 `MvxAddressTable` webcomponent has an incompatible
 * Ledger-oriented API). Renders the keystore/PEM HD-derived address list with
 * prev/next pagination and a confirm button. `accounts[i]` is the bech32 address at
 * derivation index `startIndex + i`.
 */

export interface AddressTablePropsType extends WithClassnameType {
  accounts: string[];
  loading: boolean;
  startIndex: number;
  selectedAddress?: string;
  onGoToPrevPage: () => void;
  onGoToNextPage: () => void;
  onGoToSpecificPage: (pageIndex: number) => void;
  onSelectAddress: (address: SelectedAddress | null) => void;
  onConfirmSelectedAddress: () => void;
}

export const AddressTable = ({
  accounts,
  loading,
  startIndex,
  selectedAddress,
  onGoToPrevPage,
  onGoToNextPage,
  onSelectAddress,
  onConfirmSelectedAddress,
  className
}: AddressTablePropsType) => {
  const noAddresses = !loading && accounts.length === 0;

  return (
    <div className={classNames('flex flex-col gap-3 w-full', className)}>
      <div className='flex flex-col divide-y divide-gray-200 border border-gray-200 rounded max-h-64 overflow-y-auto'>
        {loading && (
          <div className='p-4 text-sm text-gray-500 text-center'>
            Loading addresses…
          </div>
        )}
        {noAddresses && (
          <div className='p-4 text-sm text-gray-500 text-center'>
            No addresses found.
          </div>
        )}
        {!loading &&
          accounts.map((address, offset) => {
            const index = startIndex + offset;
            const isSelected = selectedAddress === address;

            return (
              <label
                key={address}
                className={classNames(
                  'flex items-center gap-3 px-4 py-2 cursor-pointer hover:bg-slate-50',
                  { 'bg-blue-50': isSelected }
                )}
              >
                <input
                  type='radio'
                  name='keystore-address'
                  checked={isSelected}
                  onChange={() => onSelectAddress({ address, index })}
                  className='accent-blue-600'
                />
                <span className='text-xs text-gray-400 w-8'>{index}</span>
                <span className='text-sm text-gray-800'>
                  <Trim text={address} />
                </span>
              </label>
            );
          })}
      </div>

      <div className='flex items-center justify-between'>
        <Button
          type='button'
          onClick={onGoToPrevPage}
          disabled={startIndex === 0}
          className='text-sm'
        >
          Prev
        </Button>
        <Button type='button' onClick={onGoToNextPage} className='text-sm'>
          Next
        </Button>
      </div>

      <Button
        type='button'
        data-testid='confirmAddressSelection'
        onClick={onConfirmSelectedAddress}
        disabled={!selectedAddress}
        className='w-full bg-blue-600 text-white py-2 rounded disabled:opacity-50'
      >
        Access wallet
      </Button>
    </div>
  );
};
