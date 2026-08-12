import {
  faCoins,
  faLink,
  faMoneyBillTransfer,
  faSatelliteDish,
  faShieldHalved,
  IconDefinition
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { dharitriStack } from 'localConstants';

// Icons keyed by layer name -- gives each row a real visual anchor instead
// of reading as a plain text table. Matches the bg-canopy-bg3 icon-swatch
// convention already established in Unlock's ProviderCards.tsx.
const icons: Record<string, IconDefinition> = {
  'Dharitri L1': faLink,
  DRWA: faShieldHalved,
  Solum: faSatelliteDish,
  DugongPay: faMoneyBillTransfer,
  COME: faCoins
};

export const StackSection = () => {
  return (
    <section id='stack' className='px-6 py-14 sm:px-10'>
      <div className='mx-auto max-w-6xl'>
        <p className='mb-2 font-canopyMono text-[12.5px] font-semibold uppercase tracking-[0.1em] text-canopy-gold'>
          The Stack
        </p>
        <h2 className='mb-8 text-[26px] font-normal text-canopy-off'>
          One wallet, five layers.
        </h2>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5'>
          {dharitriStack.map((item, index) => {
            const isActive = 'active' in item && item.active;
            return (
              <div
                key={item.name}
                className='rounded-xl border border-canopy-line bg-canopy-bg2 p-5'
              >
                <div className='mb-4 flex items-center justify-between'>
                  <span className='flex h-10 w-10 items-center justify-center rounded-[10px] border border-canopy-line bg-canopy-bg3 text-canopy-off'>
                    <FontAwesomeIcon
                      icon={icons[item.name]}
                      className='h-4 w-4'
                    />
                  </span>
                  <span className='font-canopyMono text-[11px] text-canopy-offDim'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <p
                  className={
                    isActive
                      ? 'text-[15px] font-medium text-canopy-gold'
                      : 'text-[15px] font-medium text-canopy-off'
                  }
                >
                  {item.name}
                </p>
                <p className='mt-1 font-canopyMono text-[11.5px] text-canopy-offDim'>
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
