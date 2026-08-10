import { MxLink } from 'components/MxLink';
import { CreateRecoverRoutesEnum } from 'pages/CreateRecover/routes';

// "Canopy Split" don't-have-a-wallet links (canopy-unlock-dev-spec.md §4.5 /
// prototype .s1-newhere). The xPortal-download link moved into the QR block
// above (XPortalHeroCard) to match the prototype; the arrow direction is
// intentional -- diagonal for the external Ledger link, horizontal for the
// in-app Create flow.
export const DontHaveWalletPanel = () => {
  return (
    <div className='flex flex-wrap gap-[22px] font-canopySans text-[13px]'>
      <a
        href='https://www.ledger.com/'
        target='_blank'
        rel='noreferrer'
        className='group flex items-center gap-2 text-canopy-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
      >
        Get a Ledger
        <span className='text-xs text-canopy-offDim transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-canopy-gold motion-reduce:transition-none'>
          ↗
        </span>
      </a>
      <MxLink
        to={CreateRecoverRoutesEnum.create}
        className='group flex items-center gap-2 text-canopy-off focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
      >
        Create new wallet
        <span className='text-xs text-canopy-offDim transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-canopy-gold motion-reduce:transition-none'>
          →
        </span>
      </MxLink>
    </div>
  );
};
