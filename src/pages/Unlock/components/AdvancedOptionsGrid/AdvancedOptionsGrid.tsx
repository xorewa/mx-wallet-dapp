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
import { CanopyBadge } from '../CanopyBadge';

// Passkey isn't in the prototype's chip list (canopy-unlock-dev-spec.md
// §4.4 / dharitri-unlock-concepts.html only shows Keystore/PEM/Restore) --
// kept here deliberately, at the user's explicit request, as the exact same
// disabled "coming soon" stub this app already ships (no working login flow
// exists for it anywhere in this codebase). The "Soon" badge makes that
// state visually explicit rather than just a greyed-out, seemingly-broken
// button (per the reference mockup, dharitri-unlock-triptych.png).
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
    <div className='flex flex-nowrap gap-2 font-canopySans'>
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
            className='flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border border-canopy-line py-2 pl-2 pr-3 text-[13px] text-canopy-off transition-colors hover:border-canopy-forest hover:bg-canopy-forest/[0.08] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-canopy-line disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
          >
            <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-canopy-bg3'>
              <FontAwesomeIcon
                icon={option.icon}
                className='h-3 w-3 text-canopy-gold'
              />
            </span>
            {isLoading ? 'Connecting…' : option.label}
            {isDisabled && <CanopyBadge>Soon</CanopyBadge>}
          </button>
        );
      })}
    </div>
  );
};
