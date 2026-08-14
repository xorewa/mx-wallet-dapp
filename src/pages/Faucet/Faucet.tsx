import { useSelector } from 'react-redux';
import { Navigate, useNavigate } from 'react-router-dom';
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

  return <FaucetContent onCancel={handleFaucetCloseFlow} />;
};
