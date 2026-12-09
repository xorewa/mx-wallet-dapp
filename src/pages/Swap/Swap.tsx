import { useEffect, useRef, useState } from 'react';
import { SwapAuthorizationProvider } from '@multiversx/sdk-dapp-swap/components';
import { useSelector } from 'react-redux';
import { useSignMessage } from 'components/NetworkSwitcher/hooks/useSignMessage';
import {
  refreshNativeAuthTokenLogin,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { networkSelector } from 'redux/selectors';
import { NativeSwapForm } from './NativeSwapForm';

const SwapSession = ({
  graphQLAddress,
  apiAddress,
  address,
  chainId,
  currency,
  balance,
  decimals
}: {
  graphQLAddress: string;
  apiAddress: string;
  address: string;
  chainId: string;
  currency: string;
  balance: string;
  decimals: number;
}) => {
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(true);
  const signMessage = useSignMessage();
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const connect = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const accessToken = await refreshNativeAuthTokenLogin({
        signMessageCallback: signMessage,
        nativeAuthClientConfig: { apiAddress, origin: window.location.origin }
      });
      if (active.current) {
        if (!accessToken) throw new Error('Authentication required.');
        setToken(accessToken);
      }
    } catch {
      if (active.current)
        setError('Could not authenticate with the swap service. Please retry.');
    } finally {
      if (active.current) setBusy(false);
    }
  };
  if (!token)
    return (
      <section className='rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5 space-y-3'>
        <h2 className='text-lg font-semibold'>Connect to native swap</h2>
        <p>
          Authenticate your wallet to request executable xExchange quotes. No
          transaction is signed or submitted until you review and confirm a
          swap.
        </p>
        <button
          type='button'
          disabled={busy}
          onClick={() => void connect()}
          className='rounded-lg bg-brand px-4 py-2 font-semibold text-neutral-900 disabled:opacity-50'
        >
          Connect to swap service
        </button>
        {error && (
          <p role='alert' className='text-danger-400'>
            {error}
          </p>
        )}
      </section>
    );
  return (
    <SwapAuthorizationProvider
      graphQLAddress={graphQLAddress}
      accessToken={token}
    >
      <NativeSwapForm
        apiAddress={apiAddress}
        address={address}
        chainId={chainId}
        currency={currency}
        balance={balance}
        decimals={decimals}
      />
    </SwapAuthorizationProvider>
  );
};
export const Swap = () => {
  const { activeNetwork } = useSelector(networkSelector);
  const { address, account } = useGetAccountInfo();
  const {
    network: { chainId, egldLabel, decimals }
  } = useGetNetworkConfig();
  const graphQLAddress = activeNetwork.swapGraphQlAddress;
  if (!graphQLAddress)
    return (
      <p className='p-8 text-center text-sm text-canopy-offDim'>
        Swap isn&apos;t available on this network yet.
      </p>
    );
  return (
    <SwapSession
      key={JSON.stringify([
        address,
        chainId,
        activeNetwork.apiAddress,
        graphQLAddress
      ])}
      graphQLAddress={graphQLAddress}
      apiAddress={activeNetwork.apiAddress}
      address={address}
      chainId={chainId}
      currency={egldLabel}
      decimals={Number(decimals ?? 18)}
      balance={account.balance}
    />
  );
};
