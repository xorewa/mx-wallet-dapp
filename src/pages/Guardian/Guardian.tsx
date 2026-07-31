import { useState } from 'react';
import {
  faChevronRight,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useGetAccountInfo } from 'lib/sdkDapp';
import { AuthRedirectWrapper } from 'wrappers';

interface AccordionRowProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
}

// The reference site's expanded content for these two sections hasn't been
// verified yet, so only the collapsed row (title + chevron) is built here.
const AccordionRow = ({ title, isOpen, onToggle }: AccordionRowProps) => (
  <button
    className='flex w-full items-center justify-between border-t border-neutral-800 py-6 text-left first:border-t-0'
    onClick={onToggle}
    type='button'
  >
    <span className='text-2xl font-medium text-neutral-200'>{title}</span>
    <FontAwesomeIcon
      icon={faChevronRight}
      className={classNames('h-4 w-4 text-neutral-500 transition-transform', {
        'rotate-90': isOpen
      })}
    />
  </button>
);

export const Guardian = () => {
  const { account } = useGetAccountInfo();
  const [openSection, setOpenSection] = useState<string | null>(null);

  const toggleSection = (section: string) =>
    setOpenSection((current) => (current === section ? null : section));

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center gap-2 rounded-medium bg-neutral-825 px-6 py-4 text-sm text-neutral-400'>
          <FontAwesomeIcon icon={faShieldHalved} className='h-4 w-4' />
          Your account status:{' '}
          <span className='text-neutral-200'>
            {account.isGuarded ? 'guarded' : 'not guarded'}
          </span>
        </div>

        <div className='rounded-medium bg-neutral-950 p-8'>
          <h1 className='max-w-xl text-3xl font-semibold text-neutral-100'>
            Secure your wallet and funds with a 2-factor authentication
            guardian.
          </h1>
          <button
            className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
            disabled
            title='Coming in a later phase'
            type='button'
          >
            Add a guardian to this wallet
          </button>
        </div>

        <div className='rounded-medium bg-neutral-825 px-6'>
          <AccordionRow
            title='How it works'
            isOpen={openSection === 'how-it-works'}
            onToggle={() => toggleSection('how-it-works')}
          />
          <AccordionRow
            title='Other Guardian Options'
            isOpen={openSection === 'other-options'}
            onToggle={() => toggleSection('other-options')}
          />
        </div>
      </div>
    </AuthRedirectWrapper>
  );
};
