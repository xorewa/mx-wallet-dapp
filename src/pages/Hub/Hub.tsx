import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

// Curated links to real, independently-operated MultiversX ecosystem apps —
// no content is fetched/embedded from them here (each opens in its own tab),
// so there's nothing to fake or fabricate. Only apps whose URL was directly
// confirmed reachable are listed; nothing added from memory alone.
const ECOSYSTEM_APPS = [
  {
    name: 'xExchange',
    description: 'Swap, provide liquidity, and farm on the MultiversX DEX.',
    url: 'https://xexchange.com'
  },
  {
    name: 'xLaunchpad',
    description: 'Discover and participate in new MultiversX project launches.',
    url: 'https://xlaunchpad.com'
  },
  {
    name: 'xSpotlight',
    description: 'Browse and trade NFT collections on MultiversX.',
    url: 'https://xspotlight.com'
  },
  {
    name: 'AshSwap',
    description: 'StableSwap-style DEX for low-slippage token trades.',
    url: 'https://ashswap.io'
  },
  {
    name: 'Hatom',
    description: 'Lending and borrowing protocol on MultiversX.',
    url: 'https://hatom.com'
  }
];

export const Hub = () => (
  <div className='flex w-full flex-col gap-6'>
    <div>
      <h1 className='text-3xl font-semibold text-neutral-100'>Hub</h1>
      <p className='mt-2 text-sm text-neutral-500'>
        A curated set of independently-operated MultiversX ecosystem apps. Each
        opens in a new tab — this wallet doesn&apos;t control or vouch for their
        content.
      </p>
    </div>

    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      {ECOSYSTEM_APPS.map((app) => (
        <a
          key={app.name}
          href={app.url}
          target='_blank'
          rel='noopener noreferrer'
          className='flex flex-col gap-2 rounded-medium bg-neutral-900 p-6 hover:bg-neutral-850'
        >
          <div className='flex items-center justify-between'>
            <span className='text-base font-medium text-neutral-100'>
              {app.name}
            </span>
            <FontAwesomeIcon
              icon={faArrowUpRightFromSquare}
              className='h-3.5 w-3.5 text-neutral-500'
            />
          </div>
          <p className='text-sm text-neutral-500'>{app.description}</p>
        </a>
      ))}
    </div>
  </div>
);
