import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { featurePageLayoutCommitClassName } from 'components/Layout/FeaturePageLayout';
import { DataTestIdsEnum } from 'localConstants';

// Bug #8: this used to wrap itself in a second FeaturePageLayout even
// though Faucet.tsx is already wrapped by one via routes.tsx -- a real
// nested modal. Renders as a state inside the existing shell instead.
export const FaucetError = ({
  message,
  onDismiss
}: {
  message: string;
  onDismiss: () => void;
}) => (
  <div className='flex flex-col items-center gap-3 py-4 text-center'>
    <FontAwesomeIcon className='text-danger-500' size='3x' icon={faTimes} />
    <p
      className='text-sm text-danger-400'
      data-testid={DataTestIdsEnum.faucetErrorMessage}
    >
      {message}
    </p>
    <button
      type='button'
      onClick={onDismiss}
      className={`${featurePageLayoutCommitClassName} mt-2 w-full`}
    >
      Close
    </button>
  </div>
);
