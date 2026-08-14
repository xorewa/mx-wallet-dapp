import { faLock } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export const SecurityWarningBar = () => {
  const host = typeof window !== 'undefined' ? window.location.host : '';

  return (
    <div className='flex w-full items-center justify-center gap-2 bg-canopy-gold/10 px-4 py-2 text-center text-xs text-canopy-gold'>
      <FontAwesomeIcon icon={faLock} className='h-3 w-3' />
      <span>
        Check the URL is{' '}
        <strong className='font-bold text-canopy-off'>{host}</strong> before you
        connect
      </span>
    </div>
  );
};
