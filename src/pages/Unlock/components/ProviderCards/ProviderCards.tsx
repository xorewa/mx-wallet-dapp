import { useEffect, useState } from 'react';
import {
  faMicrochip,
  faPuzzlePiece,
  faWallet
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ProviderTypeEnum } from 'lib/sdkDapp';
import { useProviderLogin } from '../../hooks';
import { CanopyBadge } from '../CanopyBadge';

const isMetaMaskAvailable = () =>
  Boolean(
    (window as { ethereum?: { isMetaMask?: boolean } }).ethereum?.isMetaMask
  );

// The extension injects window.multiversxWallet (and the deprecated
// window.elrondWallet) with an extensionId when installed -- confirmed from
// @multiversx/sdk-extension-provider's own type defs. Same real-detection
// pattern as isMetaMaskAvailable above, just not previously used here.
const isExtensionAvailable = () =>
  Boolean(
    (window as { multiversxWallet?: { extensionId?: string } }).multiversxWallet
      ?.extensionId ||
      (window as { elrondWallet?: { extensionId?: string } }).elrondWallet
        ?.extensionId
  );

const EXTENSION_INSTALL_URL = 'https://multiversx.com/wallet';

const rows = [
  {
    label: 'Ledger',
    description:
      'Hardware wallet made by Ledger SAS — your keys never leave the device',
    icon: faMicrochip,
    type: ProviderTypeEnum.ledger,
    checkInstalled: undefined,
    installUrl: undefined
  },
  {
    label: 'Dharitri Wallet extension',
    description: 'Detected in this browser',
    notInstalledDescription:
      'Install the Dharitri Wallet extension for this browser',
    icon: faPuzzlePiece,
    type: ProviderTypeEnum.extension,
    checkInstalled: isExtensionAvailable,
    installUrl: EXTENSION_INSTALL_URL
  },
  {
    label: 'MetaMask',
    description: 'Bridge in from an EVM wallet',
    notInstalledDescription:
      'Bridge in from an EVM wallet · not installed — opens metamask.io',
    icon: faWallet,
    type: ProviderTypeEnum.metamask,
    checkInstalled: isMetaMaskAvailable,
    installUrl: 'https://metamask.io/'
  }
] as const;

interface ProviderCardsProps {
  onLoginSuccess: () => void;
}

// "Canopy Split" connection-method row list (canopy-unlock-dev-spec.md §4.3
// / prototype .s1-row). Extension/MetaMask installed-detection is real
// (window.multiversxWallet / window.ethereum.isMetaMask), not simulated --
// MetaMask's badge stays cosmetic-only (doesn't gate the click), matching
// this app's existing behavior; Extension's not-installed state now also
// redirects to an install page instead of attempting a login that can't
// succeed, per spec.
export const ProviderCards = ({ onLoginSuccess }: ProviderCardsProps) => {
  const { loginWithProvider, loadingType, error } =
    useProviderLogin(onLoginSuccess);
  const [installed, setInstalled] = useState<Record<string, boolean>>({});

  useEffect(() => {
    rows.forEach((row) => {
      if (row.checkInstalled) {
        setInstalled((prev) => ({
          ...prev,
          [row.type]: row.checkInstalled()
        }));
      }
    });
  }, []);

  return (
    <div className='font-canopySans'>
      {error && <p className='mb-2 text-xs text-canopy-terracotta'>{error}</p>}
      {rows.map((row) => {
        const isKnownInstalled = installed[row.type];
        const isNotInstalled =
          Boolean(row.checkInstalled) &&
          !isKnownInstalled &&
          Boolean(row.installUrl);
        const description =
          isNotInstalled && 'notInstalledDescription' in row
            ? row.notInstalledDescription
            : row.description;
        const isLoading = loadingType === row.type;

        return (
          <button
            key={row.label}
            type='button'
            onClick={() => {
              if (isNotInstalled && row.installUrl) {
                window.open(row.installUrl, '_blank', 'noreferrer');
                return;
              }
              loginWithProvider(row.type);
            }}
            disabled={isLoading}
            className='group flex w-full items-center gap-4 border-b border-canopy-line px-1 py-[15px] text-left transition-[padding] duration-150 hover:pl-2 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
          >
            <span className='flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[8px] bg-canopy-bg3'>
              <FontAwesomeIcon
                icon={row.icon}
                className='h-4 w-4 text-canopy-off'
              />
            </span>
            <span className='min-w-0 flex-1'>
              <span className='mb-0.5 flex items-center gap-2'>
                <span className='text-[14.5px] font-medium text-canopy-off'>
                  {row.label}
                </span>
                {row.checkInstalled && isKnownInstalled && (
                  <CanopyBadge variant='gold'>Installed</CanopyBadge>
                )}
              </span>
              <span className='block text-[12.5px] text-canopy-offDim'>
                {isLoading ? 'Connecting…' : description}
              </span>
            </span>
            <span className='shrink-0 text-[15px] text-canopy-offDim transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-canopy-gold motion-reduce:transition-none'>
              →
            </span>
          </button>
        );
      })}
    </div>
  );
};
