import { useEffect } from 'react';
import {
  faArrowRightArrowLeft,
  faFileLines,
  faFingerprint,
  faKey
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';
import { FileProviderEnum } from 'types';
import { useProviderLogin } from '../../hooks';

const options = [
  { label: 'Keystore', icon: faKey, type: FileProviderEnum.KEYSTORE },
  { label: 'PEM', icon: faFileLines, type: FileProviderEnum.PEM },
  { label: 'Passkey', icon: faFingerprint, disabled: true },
  {
    label: 'Restore',
    icon: faArrowRightArrowLeft,
    to: CreateRecoverRoutesEnum.recover
  }
] as const;

interface AdvancedOptionsGridProps {
  onLoginSuccess: () => void;
  autoOpenKeystore?: boolean;
}

export const AdvancedOptionsGrid = ({
  onLoginSuccess,
  autoOpenKeystore
}: AdvancedOptionsGridProps) => {
  const navigate = useNavigate();
  const { loginWithProvider, loadingType } = useProviderLogin(onLoginSuccess);

  useEffect(() => {
    if (autoOpenKeystore) {
      loginWithProvider(FileProviderEnum.KEYSTORE);
    }
    // Only ever fire once, right after landing here from wallet creation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className='rounded-medium bg-neutral-900 p-6'>
      <h2 className='mb-4 text-base text-neutral-200'>Advanced Options</h2>
      <div className='flex gap-6'>
        {options.map((option) => {
          const isDisabled = 'disabled' in option && option.disabled;
          const isLoading = 'type' in option && loadingType === option.type;

          return (
            <button
              key={option.label}
              type='button'
              data-testid={'type' in option ? option.type : undefined}
              disabled={isDisabled}
              title={
                isDisabled ? `${option.label} (coming soon)` : option.label
              }
              onClick={() => {
                if ('type' in option) {
                  loginWithProvider(option.type);
                } else if ('to' in option) {
                  navigate(option.to);
                }
              }}
              className='flex flex-col items-center gap-2 text-xs text-neutral-300 disabled:cursor-not-allowed disabled:opacity-40'
            >
              <span className='flex h-12 w-12 items-center justify-center rounded-low bg-neutral-800'>
                <FontAwesomeIcon
                  icon={option.icon}
                  className='h-5 w-5 text-brand'
                />
              </span>
              {isLoading ? 'Connecting…' : option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
