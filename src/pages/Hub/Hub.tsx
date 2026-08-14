import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// Curated links to real, independently-operated MultiversX ecosystem apps —
// no content is fetched/embedded from them here (each opens in its own tab),
// so there's nothing to fake or fabricate. Only apps whose URL was directly
// confirmed reachable are listed; nothing added from memory alone.
const ECOSYSTEM_APPS = [
  {
    name: 'xExchange',
    description: 'Swap and provide liquidity',
    url: 'https://xexchange.com'
  },
  {
    name: 'Hatom',
    description: 'Lending and borrowing',
    url: 'https://hatom.com'
  },
  {
    name: 'xLaunchpad',
    description: 'New project launches',
    url: 'https://xlaunchpad.com'
  },
  {
    name: 'AshSwap',
    description: 'Low-slippage stable swaps',
    url: 'https://ashswap.io'
  },
  {
    name: 'xSpotlight',
    description: 'Browse and trade collections',
    url: 'https://xspotlight.com'
  }
];

export const Hub = () => (
  <div className='flex w-full max-w-[620px] flex-col font-canopySans text-canopy-off'>
    <div className='mb-4'>
      <h1 className='text-2xl font-semibold text-canopy-off'>Explore</h1>
      <p className='mt-1.5 text-[13.5px] leading-[1.6] text-canopy-offDim'>
        Independent apps that work with your account. Each opens in a new tab —
        Dharitri doesn&apos;t operate or vouch for them.
      </p>
    </div>

    <div className='flex flex-col gap-2'>
      {ECOSYSTEM_APPS.map((app) => (
        <a
          key={app.name}
          href={app.url}
          target='_blank'
          rel='noopener noreferrer'
          className='flex items-center gap-3.5 rounded-[8px] border border-canopy-line bg-canopy-bg2 px-[15px] py-3.5 text-canopy-off hover:bg-canopy-bg3'
        >
          <span className='flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[8px] bg-canopy-bg3 text-[13px] font-medium text-canopy-offDim'>
            {app.name.slice(0, 2)}
          </span>
          <span className='flex-1'>
            <span className='block text-sm font-medium text-canopy-off'>
              {app.name}
            </span>
            <span className='block text-[13px] text-canopy-offDim'>
              {app.description} · third party
            </span>
          </span>
          <FontAwesomeIcon
            icon={faArrowUpRightFromSquare}
            className='h-3 w-3 shrink-0 text-canopy-offDim'
          />
        </a>
      ))}
    </div>
  </div>
);
