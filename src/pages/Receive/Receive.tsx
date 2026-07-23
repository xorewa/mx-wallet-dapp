import QRCode from 'react-qr-code';
import { Copy } from 'components';
import { useGetAccountInfo } from 'lib';
import { DataTestIdsEnum } from 'localConstants';

export const Receive = () => {
  const { address } = useGetAccountInfo();

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Wallet Address',
          text: address
        });
      } catch {
        // user cancelled — no-op
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard?.writeText(address);
    }
  };

  if (!address) {
    return (
      <div className='flex flex-col items-center justify-center p-8'>
        <div className='text-gray-400'>No wallet connected</div>
      </div>
    );
  }

  return (
    <div
      className='flex flex-col items-center gap-6 rounded-xl bg-white p-8'
      data-testid={DataTestIdsEnum.receiveContainer}
    >
      <h2 className='text-xl font-medium text-gray-800'>Receive</h2>

      <p className='text-center text-sm text-gray-500'>
        Scan the QR code or copy your address below to receive funds.
      </p>

      <div className='rounded-xl bg-white p-4 shadow-sm'>
        <QRCode value={address} size={200} />
      </div>

      <div className='flex w-full max-w-md items-center gap-2'>
        <div className='flex-1 truncate rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700'>
          {address}
        </div>
        <Copy value={address} />
      </div>

      <button
        onClick={handleShare}
        className='rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700'
      >
        Share Address
      </button>
    </div>
  );
};
