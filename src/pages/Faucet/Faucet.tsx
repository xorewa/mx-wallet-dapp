import { useSelector } from 'react-redux';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, PrivateKeyCheckWrapper } from 'components';
import { DataTestIdsEnum } from 'localConstants';
import { RootState } from 'redux/store';
import { routeNames } from 'routes';
import { FaucetContent } from './components/FuacetContent/FaucetContent';
// import.meta.env accessed inside component to support Jest CJS

// hasFaucet computed inside component

export const Faucet = () => {
  // Access env safely — Vite injects import.meta.env at build time, Jest doesn't support it
  const sitekey = (typeof window !== 'undefined' && (window as any).__VITE_ENV__?.VITE_APP_GOOGLE_RECAPTCHA_KEY) || process?.env?.VITE_APP_GOOGLE_RECAPTCHA_KEY;
  const mswFlag = (typeof window !== 'undefined' && (window as any).__VITE_ENV__?.VITE_APP_MSW) || process?.env?.VITE_APP_MSW;
  const hasFaucet = mswFlag === 'true' || Boolean(sitekey);
  const navigate = useNavigate();
  const { activeNetwork } = useSelector((state: RootState) => state.network);

  if (!hasFaucet || !activeNetwork.faucet) {
    // Faucet does not work without google recaptcha key, unless recaptchaBypass is specified (sovereign)
    return <Navigate to={routeNames.dashboard} />;
  }

  const handleFaucetCloseFlow = () => {
    navigate(routeNames.dashboard);
  };

  return (
    <PrivateKeyCheckWrapper>
      <div
        className='flex flex-col p-6 max-w-2xl w-full bg-white shadow-md rounded h-full'
        data-testid={DataTestIdsEnum.faucetPage}
      >
        <FaucetContent />
        <Button
          data-testid={DataTestIdsEnum.cancelFaucetBtn}
          className='mx-auto text-blue-600 text-sm'
          id='closeButton'
          onClick={handleFaucetCloseFlow}
        >
          Cancel
        </Button>
      </div>
    </PrivateKeyCheckWrapper>
  );
};
