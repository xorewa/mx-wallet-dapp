import {
  faArrowRightArrowLeft,
  faChartLine,
  faMicrochip,
  faPuzzlePiece,
  IconDefinition
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useGetNetworkConfig } from 'lib/sdkDapp';

interface FeatureItem {
  icon: IconDefinition;
  title: string;
  description: string;
}

// "Canopy Landing" feature grid: each item is wrapped in a real bordered +
// filled card (bg-canopy-bg2) rather than a floating icon+text pair, so the
// row reads as a cohesive grid instead of scattered icons. Icon swatch uses
// the same bg-canopy-bg3 convention already established in Unlock's
// ProviderCards.tsx. "Hardware wallet" uses the same faMicrochip icon as
// Unlock's real Ledger provider entry, since that's a genuinely supported
// provider, not a placeholder claim.
export const FeatureGrid = () => {
  const {
    network: { egldLabel }
  } = useGetNetworkConfig();

  // Built inside the component (not a module-level constant) so the ticker
  // reads from the real network config instead of a hardcoded literal --
  // this used to hardcode "REWA" here while the rest of the app rendered
  // xEGLD from network.egldLabel (bug #16).
  const features: FeatureItem[] = [
    {
      icon: faArrowRightArrowLeft,
      title: `Buy, store, send and swap ${egldLabel}`,
      description: 'On desktop and mobile, with the same account everywhere.'
    },
    {
      icon: faPuzzlePiece,
      title: 'Connect to ecosystem dApps',
      description: 'DRWA, Solum and DugongPay, plus any app built on the stack.'
    },
    {
      icon: faMicrochip,
      title: 'Use a hardware wallet',
      description: 'Sign safely with Ledger — your keys never leave the device.'
    },
    {
      icon: faChartLine,
      title: 'Understand your activity',
      description: 'Every transaction, stake and transfer in one clear view.'
    }
  ];

  return (
    <section className='border-t border-canopy-line px-6 py-14 sm:px-10'>
      <div className='mx-auto max-w-6xl'>
        <p className='mb-2 font-canopyMono text-[12.5px] font-semibold uppercase tracking-[0.1em] text-canopy-gold'>
          What you can do
        </p>
        <h2 className='mb-8 text-[26px] font-normal text-canopy-off'>
          Everything a wallet should do — nothing it shouldn&apos;t.
        </h2>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {features.map((feature) => (
            <div
              key={feature.title}
              className='rounded-xl border border-canopy-line bg-canopy-bg2 p-5'
            >
              <span className='mb-4 flex h-11 w-11 items-center justify-center rounded-[11px] border border-canopy-line bg-canopy-bg3 text-canopy-gold'>
                <FontAwesomeIcon icon={feature.icon} className='h-4 w-4' />
              </span>
              <p className='mb-1 text-[15px] font-medium text-canopy-off'>
                {feature.title}
              </p>
              <p className='text-[13px] text-canopy-offDim'>
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
