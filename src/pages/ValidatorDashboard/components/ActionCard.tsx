import { PropsWithChildren, ReactNode } from 'react';

interface ActionCardProps extends PropsWithChildren {
  title: string;
  description: string;
  isOpen: boolean;
  onToggle: () => void;
  actionLabel: string;
  disabled?: boolean;
  disabledReason?: string;
  footer?: ReactNode;
  readMoreUrl?: string;
}

// Shared shell for the four write-action cards (Top Up / Remove Stake /
// Change Rewards Address / Convert to Staking Provider) -- each toggles its
// own inline form below the description, matching the reference wallet's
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
  readMoreUrl,
  children
}: ActionCardProps) => (
  <div className='rounded-medium bg-neutral-900 p-6'>
    <h3 className='text-base font-medium text-neutral-100'>{title}</h3>
    <p className='mt-2 text-sm text-neutral-500'>{description}</p>
    <button
      type='button'
      onClick={onToggle}
      disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className='mt-4 w-full rounded-low bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500'
    >
      {actionLabel}
    </button>
    {isOpen && (
      <div className='mt-4 flex flex-col gap-3 border-t border-neutral-800 pt-4'>
        {children}
        {footer}
      </div>
    )}
    {readMoreUrl && (
      <a
        href={readMoreUrl}
        target='_blank'
        rel='noopener noreferrer'
        className='mt-3 block text-right text-xs text-neutral-500 hover:text-neutral-300'
      >
        Read More ↗
      </a>
    )}
  </div>
);
