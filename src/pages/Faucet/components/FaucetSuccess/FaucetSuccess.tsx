import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { featurePageLayoutCommitClassName } from 'components/Layout/FeaturePageLayout';
import { DataTestIdsEnum } from 'localConstants';

export const FaucetSuccess = ({
  token,
  onDismiss
}: {
  token: string;
  onDismiss: () => void;
}) => (
  <div className='flex flex-col items-center gap-3 py-4 text-center'>
    <FontAwesomeIcon className='text-success-500' size='3x' icon={faCheck} />
    <p
      className='text-sm text-success-400'
      data-testid={DataTestIdsEnum.faucetSuccessMessage}
    >
      {token} have been sent to your address.
    </p>
    <button
      type='button'
      onClick={onDismiss}
      className={`${featurePageLayoutCommitClassName} mt-2 w-full`}
    >
      Done
    </button>
  </div>
);
