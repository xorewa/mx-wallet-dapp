import { useSelector } from 'react-redux';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from 'components/Button';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { RootState } from 'redux/store';
import { FaucetContent } from './components/FuacetContent/FaucetContent';

export const Faucet = () => {
  const navigate = useNavigate();
  const { activeNetwork } = useSelector((state: RootState) => state.network);

  if (!activeNetwork.faucet) {
    return <Navigate to={RouteNamesEnum.dashboard} />;
  }

  const handleFaucetCloseFlow = () => {
    navigate(RouteNamesEnum.dashboard);
  };

  return (
    <>
      <FaucetContent />
      <Button
        data-testid={DataTestIdsEnum.cancelFaucetBtn}
        className='mx-auto text-blue-600 text-sm'
        id='closeButton'
        onClick={handleFaucetCloseFlow}
      >
        Cancel
      </Button>
    </>
  );
};
