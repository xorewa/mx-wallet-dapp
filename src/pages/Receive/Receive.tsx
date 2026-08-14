import { useState } from 'react';
import {
  faArrowUpRightFromSquare,
  faCopy
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import QRCode from 'react-qr-code';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';

// Section J / "was 07": address used to be a running-text brand-green
// line with Close as the only filled button -- Copy address is the real
// primary action here and is now styled as one; Close moved into the
// shared FeaturePageLayout shell (the X button), so this component only
// owns its own content + action row.
export const Receive = () => {
  const { address } = useGetAccountInfo();
  const { network } = useGetNetworkConfig();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable (insecure context, permission
      // denied) -- the address is already shown in a selectable well below,
      // so there's a real fallback path even if this silently no-ops.
    }
  };

  return (
    <div className='flex flex-col items-center gap-[18px]'>
      <div className='rounded-[14px] border border-canopy-line bg-canopy-off p-3.5'>
        <QRCode value={address ?? ''} size={180} fgColor='#0A130E' />
      </div>

      <div className='w-full'>
        <div className='mb-[7px] font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
          Your address
        </div>
        <div className='rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px]'>
          <span className='break-all font-canopyMono text-[13px] leading-[1.5] text-canopy-off'>
            {address}
          </span>
        </div>
      </div>

      <div className='flex w-full gap-2.5'>
        <button
          type='button'
          onClick={handleCopy}
          className='flex flex-[2] items-center justify-center gap-2 rounded-[8px] border-0 bg-brand py-[11px] text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2'
        >
          <FontAwesomeIcon icon={faCopy} className='h-3 w-3' />
          {copied ? 'Copied!' : 'Copy address'}
        </button>
        <a
          href={`${network.explorerAddress}/accounts/${address}`}
          target='_blank'
          rel='noopener noreferrer'
          className='flex flex-1 items-center justify-center gap-2 rounded-[8px] border border-canopy-lineStrong bg-transparent py-[11px] text-sm font-medium text-canopy-off transition-colors hover:bg-canopy-bg3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
        >
          <FontAwesomeIcon
            icon={faArrowUpRightFromSquare}
            className='h-[11px] w-[11px]'
          />
          Explorer
        </a>
      </div>

      <p className='text-center text-[12.5px] leading-[1.55] text-canopy-offDim'>
        Only send Dharitri-network assets here. Anything sent from another chain
        without the bridge is unrecoverable.
      </p>
    </div>
  );
};
