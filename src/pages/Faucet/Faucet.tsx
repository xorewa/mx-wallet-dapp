import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { RouteNamesEnum } from 'localConstants/routes';
import { RootState } from 'redux/store';
import { FaucetError } from './components/FaucetError/FaucetError';
import { FaucetContent } from './components/FuacetContent/FaucetContent';

export const Faucet = () => {
  const navigate = useNavigate();
  const { activeNetwork } = useSelector((state: RootState) => state.network);

  const handleFaucetCloseFlow = () => {
    navigate(RouteNamesEnum.dashboard);
  };

  if (!activeNetwork.faucet) {
    return (
      <FaucetError
        message='Faucet is not available on this network.'
        onDismiss={handleFaucetCloseFlow}
      />
    );
  }

  return <FaucetContent onCancel={handleFaucetCloseFlow} />;
};
