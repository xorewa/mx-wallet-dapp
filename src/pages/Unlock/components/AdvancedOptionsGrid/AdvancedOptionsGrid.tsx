import { useEffect, useRef, useState } from 'react';
import {
  faArrowRightArrowLeft,
  faFileLines,
  faFingerprint,
  faKey
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';
import {
  isPasskeyAvailable,
  preparePasskeyCreation
} from 'providers/Passkey/PasskeyWalletProvider';
import { networkSelector } from 'redux/selectors';
import { FileProviderEnum } from 'types';
import { useProviderLogin } from '../../hooks';

const options = [
  {
    label: 'Keystore + password',
    icon: faKey,
    type: FileProviderEnum.KEYSTORE
  },
  { label: 'PEM file', icon: faFileLines, type: FileProviderEnum.PEM },
  {
    label: 'Recover secret phrase',
    icon: faArrowRightArrowLeft,
    to: CreateRecoverRoutesEnum.recover
  },
  { label: 'Passkey', icon: faFingerprint, type: FileProviderEnum.PASSKEY }
] as const;

interface AdvancedOptionsGridProps {
  onLoginSuccess: () => void;
  autoOpenKeystore?: boolean;
}

// "Canopy Split" advanced-options chip row (canopy-unlock-dev-spec.md §4.4 /
// prototype .s1-adv-links). The group label/divider lives in Unlock.tsx via
// CanopySectionLabel, not here.
export const AdvancedOptionsGrid = ({
  onLoginSuccess,
  autoOpenKeystore
}: AdvancedOptionsGridProps) => {
  const navigate = useNavigate();
  const { loginWithProvider, loadingType, error } =
    useProviderLogin(onLoginSuccess);

  const { activeNetwork } = useSelector(networkSelector);
  const passkeyAvailable = isPasskeyAvailable(activeNetwork);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const creationLock = useRef(false);

  useEffect(() => {
    if (autoOpenKeystore) {
      loginWithProvider(FileProviderEnum.KEYSTORE);
    }
    // Only ever fire once, right after landing here from wallet creation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className='grid grid-cols-1 gap-2.5 font-canopySans sm:grid-cols-2'>
      {options
        .filter(
          (option) =>
            !(
              'type' in option &&
              option.type === FileProviderEnum.PASSKEY &&
              activeNetwork.id === 'mainnet'
            )
        )
        .map((option) => {
          const isDisabled =
            Boolean(loadingType) ||
            ('type' in option &&
              option.type === FileProviderEnum.PASSKEY &&
              !passkeyAvailable);
          const isLoading = 'type' in option && loadingType === option.type;

          return (
            <button
              key={option.label}
              type='button'
              data-testid={'type' in option ? option.type : undefined}
              disabled={isDisabled}
              title={option.label}
              onClick={() => {
                if ('type' in option) {
                  loginWithProvider(option.type);
                } else if ('to' in option) {
                  navigate(option.to);
                }
              }}
              className={`flex items-center gap-3 rounded-[8px] border py-3 pl-3 pr-4 text-left transition-colors disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg ${
                isDisabled
                  ? 'border-dashed border-canopy-line opacity-60 hover:border-canopy-line'
                  : 'border-canopy-line hover:border-canopy-forest hover:bg-canopy-forest/[0.08]'
              }`}
            >
              <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-canopy-bg3'>
                <FontAwesomeIcon
                  icon={option.icon}
                  className={`h-3 w-3 ${
                    isDisabled ? 'text-canopy-offDim' : 'text-canopy-gold'
                  }`}
                />
              </span>
              <span
                className={`flex-1 text-[13.5px] font-medium ${
                  isDisabled ? 'text-canopy-offDim' : 'text-canopy-off'
                }`}
              >
                {isLoading ? 'Connecting…' : option.label}
              </span>
              {isDisabled && (
                <span className='shrink-0 font-canopyMono text-[10px] uppercase tracking-[0.03em] text-canopy-offDim'>
                  Unavailable
                </span>
              )}
            </button>
          );
        })}
      {passkeyAvailable && (
        <div className='sm:col-span-2'>
          <button
            type='button'
            disabled={Boolean(loadingType)}
            className='text-canopy-gold underline'
            onClick={() => setCreating((value) => !value)}
          >
            Create a passkey wallet
          </button>
          {creating && (
            <form
              className='mt-3 flex flex-col gap-2'
              onSubmit={async (event) => {
                event.preventDefault();
                if (!name.trim() || loadingType || creationLock.current) return;
                creationLock.current = true;
                preparePasskeyCreation(name.trim());
                try {
                  await loginWithProvider(FileProviderEnum.PASSKEY);
                } finally {
                  // Failed provider initialization must not leave a creation
                  // intent for the next ordinary Passkey login.
                  preparePasskeyCreation();
                  creationLock.current = false;
                }
              }}
            >
              <label htmlFor='passkey-name'>Wallet name</label>
              <input
                id='passkey-name'
                className='rounded-lg border border-canopy-line bg-canopy-bg3 p-2'
                value={name}
                maxLength={100}
                required
                onChange={(event) => setName(event.target.value)}
              />
              <button
                type='submit'
                disabled={!name.trim() || Boolean(loadingType)}
                className='rounded-lg bg-brand p-2 text-neutral-900'
              >
                Create passkey
              </button>
            </form>
          )}
        </div>
      )}
      {error && (
        <p role='alert' className='text-red-400 sm:col-span-2'>
          {error}
        </p>
      )}
    </div>
  );
};
