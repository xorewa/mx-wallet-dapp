import {
  faQuestion,
  faTableCellsLarge
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// "Canopy Split" header (canopy-unlock-dev-spec.md §3.1 / prototype .s1-header):
// wordmark left, two icon buttons right. The centered "Connect your wallet"
// title from the prototype was dropped at the user's explicit request -- it
// duplicated the "Unlock your wallet" <h1> in the task panel (which also
// fixes an accessibility issue: this page previously had two <h1>s). The
// icon buttons remain non-functional placeholders, matching both the
// prototype (plain, unbound elements) and this app's prior behavior.
export const UnlockHeader = () => {
  return (
    <header className='relative z-10 flex items-center justify-between border-b border-canopy-line bg-canopy-bg px-8 py-[18px] font-canopySans text-canopy-off'>
      <div className='flex items-center gap-1.5 text-sm font-semibold tracking-[0.01em]'>
        Dharitri<span className='text-canopy-gold'>·</span>Wallet
      </div>

      <div className='flex items-center gap-2.5'>
        <button
          type='button'
          aria-label='Help'
          className='flex h-[30px] w-[30px] items-center justify-center rounded-full border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faQuestion} className='h-3 w-3' />
        </button>
        <button
          type='button'
          aria-label='Apps'
          className='flex h-[30px] w-[30px] items-center justify-center rounded-full border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faTableCellsLarge} className='h-3 w-3' />
        </button>
      </div>
    </header>
  );
};
