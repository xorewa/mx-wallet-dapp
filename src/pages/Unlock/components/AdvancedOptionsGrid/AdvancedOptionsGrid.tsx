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

// Passkey isn't in the prototype's chip list (canopy-unlock-dev-spec.md
// §4.4 / dharitri-unlock-concepts.html only shows Keystore/PEM/Restore) --
// kept here deliberately, at the user's explicit request, as the exact same
// disabled "coming soon" stub this app already ships (no working login flow
// exists for it anywhere in this codebase). The "Soon" badge makes that
// state visually explicit rather than just a greyed-out, seemingly-broken
// button (per the reference mockup, dharitri-unlock-triptych.png).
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
  { label: 'Passkey', icon: faFingerprint, disabled: true }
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
  const { loginWithProvider, loadingType } = useProviderLogin(onLoginSuccess);

  useEffect(() => {
    if (autoOpenKeystore) {
      loginWithProvider(FileProviderEnum.KEYSTORE);
    }
    // Only ever fire once, right after landing here from wallet creation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className='grid grid-cols-1 gap-2.5 font-canopySans sm:grid-cols-2'>
      {options.map((option) => {
        const isDisabled = 'disabled' in option && option.disabled;
        const isLoading = 'type' in option && loadingType === option.type;

        return (
          <button
            key={option.label}
            type='button'
            data-testid={'type' in option ? option.type : undefined}
            disabled={isDisabled}
            title={isDisabled ? `${option.label} (coming soon)` : option.label}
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
                Soon
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
