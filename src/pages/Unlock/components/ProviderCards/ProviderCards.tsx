import { useEffect, useState } from 'react';
import {
  faMicrochip,
  faPuzzlePiece,
  faWallet
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ProviderTypeEnum } from 'lib/sdkDapp';
import { useProviderLogin } from '../../hooks';

const isMetaMaskAvailable = () =>
  Boolean(
    (window as { ethereum?: { isMetaMask?: boolean } }).ethereum?.isMetaMask
  );

const cards = [
  {
    label: 'Chrome Extension',
    description: 'Use the MultiversX Wallet for your browser.',
    icon: faPuzzlePiece,
    type: ProviderTypeEnum.extension,
    checkInstalled: undefined
  },
  {
    label: 'Ledger',
    description: 'Use any of your Ledger hardware wallets.',
    icon: faMicrochip,
    type: ProviderTypeEnum.ledger,
    checkInstalled: undefined
  },
  {
    label: 'MetaMask',
    description: 'Use the MetaMask Wallet for your browser.',
    icon: faWallet,
    type: ProviderTypeEnum.metamask,
    checkInstalled: isMetaMaskAvailable
  }
] as const;

interface ProviderCardsProps {
  onLoginSuccess: () => void;
}

export const ProviderCards = ({ onLoginSuccess }: ProviderCardsProps) => {
  const { loginWithProvider, loadingType, error } =
    useProviderLogin(onLoginSuccess);
  const [installed, setInstalled] = useState<Record<string, boolean>>({});

  useEffect(() => {
    cards.forEach((card) => {
      if (card.checkInstalled) {
        setInstalled((prev) => ({
          ...prev,
          [card.type]: card.checkInstalled()
        }));
      }
    });
  }, []);

  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
      {error && (
        <p className='col-span-full text-xs text-danger-400'>{error}</p>
      )}
      {cards.map((card) => {
        const isKnownInstalled = installed[card.type];

        return (
          <div
            key={card.label}
            className='flex flex-col justify-between rounded-medium bg-neutral-900 p-5'
          >
            <div>
              <FontAwesomeIcon
                icon={card.icon}
                className='mb-3 h-6 w-6 text-brand'
              />
              <h3 className='text-base font-semibold text-neutral-100'>
                {card.label}
              </h3>
              <p className='mt-1 text-xs text-neutral-500'>
                {card.description}
              </p>
            </div>
            <div className='mt-4 flex items-center justify-between'>
              {card.checkInstalled && isKnownInstalled && (
                <span className='text-xs text-brand'>Installed ✓</span>
              )}
              <button
                type='button'
                onClick={() => loginWithProvider(card.type)}
                disabled={loadingType === card.type}
                className='ml-auto flex items-center gap-1 rounded-low bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700 disabled:opacity-60'
              >
                {loadingType === card.type ? 'Connecting…' : 'Open →'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
