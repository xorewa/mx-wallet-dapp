import {
  faQuestion,
  faTableCellsLarge
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSelector } from 'react-redux';
import { networkSelector } from 'redux/selectors';
import MultiversXLogo from '../../../../assets/img/multiversx-logo.svg?react';

export const UnlockHeader = () => {
  const { activeNetwork } = useSelector(networkSelector);

  return (
    <header className='flex items-center justify-between px-6 py-4'>
      <div className='flex items-center gap-2'>
        <MultiversXLogo className='h-6' />
        <span className='h-4 w-px bg-neutral-700' />
        <span className='text-sm text-neutral-200'>
          Wallet ({activeNetwork.name})
        </span>
      </div>

      <h1 className='text-lg text-neutral-200'>Connect your wallet</h1>

      <div className='flex items-center gap-2'>
        <button
          type='button'
          aria-label='Help'
          className='flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
        >
          <FontAwesomeIcon icon={faQuestion} className='h-3.5 w-3.5' />
        </button>
        <button
          type='button'
          aria-label='Apps'
          className='flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
        >
          <FontAwesomeIcon icon={faTableCellsLarge} className='h-3.5 w-3.5' />
        </button>
      </div>
    </header>
  );
};
