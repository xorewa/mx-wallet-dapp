import { faCheckCircle } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';
import { PageState } from 'components/PageState';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { ReDownloadButton } from './ReDownloadButton';
import { CreateRecoverDownloadType } from './types';

export const CreateRecoverDownloadScreen = ({
  keystoreString,
  createdAddress,
  infoSection,
  hasDownload = true,
  accessWalletBtnLabel = 'Access Wallet'
}: CreateRecoverDownloadType) => {
  const navigate = useNavigate();

  return (
    <>
      <div className='flex flex-col items-center justify-center gap-4 w-full'>
        <PageState
          icon={faCheckCircle}
          iconClass='fa-3x text-canopy-forest'
          iconBgClass='bg-canopy-bg3'
          className='mx-auto text-center'
          description={infoSection}
        />

        <button
          type='button'
          className='text-sm text-canopy-gold hover:underline'
          data-testid={DataTestIdsEnum.accessWalletBtn}
          onClick={() =>
            navigate(RouteNamesEnum.unlock, {
              state: { autoOpenKeystore: true }
            })
          }
        >
          {accessWalletBtnLabel}
        </button>

        {hasDownload && (
          <ReDownloadButton
            keystoreString={keystoreString}
            address={createdAddress}
          />
        )}
      </div>
    </>
  );
};
