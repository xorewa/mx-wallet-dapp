import { PropsWithChildren, ReactNode } from 'react';
import classNames from 'classnames';

interface ActionCardProps extends PropsWithChildren {
  title: string;
  description: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  actionLabel: string;
  disabled?: boolean;
  disabledReason?: string;
  footer?: ReactNode;
  // Section H: the mockup's 2x2 action grid gives each card a distinct
  // button treatment by consequence, not four identical green slabs --
  // Top up is the one unambiguously safe/primary action, Remove is
  // destructive, everything else is a neutral outlined choice.
  variant?: 'primary' | 'neutral' | 'destructive';
}

const buttonClassNameByVariant = {
  primary:
    'border-0 bg-brand text-neutral-900 hover:opacity-90 disabled:bg-canopy-bg3 disabled:text-canopy-offDim disabled:opacity-100',
  neutral:
    'border border-canopy-lineStrong bg-transparent text-canopy-off hover:bg-canopy-bg3 disabled:text-canopy-offDim',
  destructive:
    'border border-danger-600/40 bg-transparent text-danger-400 hover:bg-danger-950 disabled:text-canopy-offDim disabled:border-canopy-lineStrong'
};

// Shared shell for the four write-action cards (Top Up / Remove Stake /
// Change Rewards Address / Convert to Staking Provider) -- each toggles its
// own inline form below the row, matching the reference wallet's
// "description + button" card, extended with an expandable form since our
// buttons build and send a real transaction rather than just linking out.
export const ActionCard = ({
  title,
  description,
  isOpen,
  onToggle,
  actionLabel,
  disabled,
  disabledReason,
  footer,
  variant = 'neutral',
  children
}: ActionCardProps) => (
  <div
    className={classNames(
      'rounded-[14px] p-5',
      variant === 'destructive'
        ? 'border border-danger-600/25'
        : 'border border-canopy-line bg-canopy-bg2'
    )}
  >
    <div className='flex items-center justify-between gap-4'>
      <div>
        <div className='text-[15px] font-medium text-canopy-off'>{title}</div>
        <p className='mt-1 max-w-[44ch] text-[13px] leading-[1.5] text-canopy-offDim'>
          {description}
        </p>
      </div>
      <button
        type='button'
        onClick={onToggle}
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        className={classNames(
          'shrink-0 rounded-[8px] px-[18px] py-[9px] text-sm font-semibold transition-colors disabled:cursor-not-allowed',
          buttonClassNameByVariant[variant]
        )}
      >
        {actionLabel}
      </button>
    </div>
    {isOpen && (
      <div className='mt-4 flex flex-col gap-3 border-t border-canopy-line pt-4'>
        {children}
        {footer}
      </div>
    )}
  </div>
);
