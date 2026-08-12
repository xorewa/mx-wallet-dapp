import { faLock } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export const SecurityWarningBar = () => {
  const host = typeof window !== 'undefined' ? window.location.host : '';

  return (
    <div className='flex w-full items-center justify-center gap-2 bg-canopy-gold px-4 py-2 text-center text-xs text-canopy-bg'>
      <FontAwesomeIcon icon={faLock} className='h-3 w-3' />
      <span>
        Protect your funds. Make sure the URL is{' '}
        <strong className='font-bold'>https://{host}</strong>
      </span>
    </div>
  );
};
