import { useEffect } from 'react';
import { DataTestIdsEnum, IS_TEST } from 'localConstants';
import { CreateRecoverDownloadScreen } from './CreateRecoverDownloadScreen';
import { CreateRecoverDownloadType } from './types';
import { downloadFile } from '../../helpers';

export const CreateRecoverDownload = ({
  keystoreString,
  createdAddress
}: CreateRecoverDownloadType) => {
  useEffect(() => {
    if (!IS_TEST) {
      downloadFile({
        data: keystoreString,
        name: createdAddress,
        fileType: 'json'
      });
    }
  }, []);

  const infoSection = (
    <div className='mb-6 flex flex-col items-center gap-1 text-center'>
      <h3 className='text-lg font-medium text-canopy-off'>Wallet created!</h3>
      <p
        className='text-sm text-canopy-offDim'
        data-testid={DataTestIdsEnum.modalSubtitle}
      >
        Great work. You downloaded the Keystore file. <br /> Save it, you’ll
        need it to access your wallet.
      </p>
    </div>
  );

  return (
    <CreateRecoverDownloadScreen
      keystoreString={keystoreString}
      createdAddress={createdAddress}
      infoSection={infoSection}
    />
  );
};
