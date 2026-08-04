import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import QRCode from 'react-qr-code';
import { useCloseToolModal } from 'hooks';
import {
  CopyButton,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';

export const Receive = () => {
  const { address } = useGetAccountInfo();
  const { network } = useGetNetworkConfig();
  const closeToolModal = useCloseToolModal();

  return (
    <div className='flex flex-col items-center gap-4 p-2'>
      <p className='text-xs text-neutral-500'>Your address</p>
      <div className='flex items-center gap-2 text-sm text-brand'>
        <span className='break-all text-center'>{address}</span>
        <CopyButton text={address} />
        <a
          href={`${network.explorerAddress}/accounts/${address}`}
          target='_blank'
          rel='noopener noreferrer'
          aria-label='View on explorer'
          className='text-neutral-500 hover:text-neutral-300'
        >
          <FontAwesomeIcon
            icon={faArrowUpRightFromSquare}
            className='h-3 w-3'
          />
        </a>
      </div>

      <QRCode
        className='rounded-lg border-8 border-white bg-white'
        value={address ?? ''}
        size={200}
        fgColor='#030712'
      />

      <button
        type='button'
        onClick={closeToolModal}
        className='w-full rounded-low bg-neutral-800 px-5 py-3 text-sm font-semibold text-neutral-200 hover:bg-neutral-700'
      >
        Close
      </button>
    </div>
  );
};
