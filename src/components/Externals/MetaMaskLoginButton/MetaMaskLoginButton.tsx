import { useState } from 'react';
// Lazy-loaded to avoid @noble/hashes resolution issues in Vite build
// Provider is loaded dynamically when the user clicks the login button

interface MetaMaskLoginButtonPropsType {
  loginButtonText?: string;
  callbackRoute?: string;
  nativeAuth?: boolean;
  onLoginRedirect?: () => void;
  token?: string;
  className?: string;
  'data-testid'?: string;
}

export const MetaMaskLoginButton = ({
  loginButtonText = 'MetaMask',
  callbackRoute,
  onLoginRedirect,
  token,
  className = '',
  ...props
}: MetaMaskLoginButtonPropsType) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    const { MetamaskProvider } = await import('@multiversx/sdk-metamask-provider');

    if (!MetamaskProvider.isMetamaskInstalled()) {
      setError('MetaMask extension not detected');
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const provider = MetamaskProvider.getInstance();
      await provider.init();
      await provider.login({ token });

      // Store the address for the app to pick up
      // When initApp migration (Phase 7) lands, this will be handled by the SDK store.
      // For now, redirect to callback route.
      if (onLoginRedirect) {
        onLoginRedirect();
      } else if (callbackRoute) {
        window.location.href = callbackRoute;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MetaMask login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={className}>
      <button
        type='button'
        className='inline-block w-full rounded-lg bg-[#f6851b] px-4 py-2 text-center text-sm font-medium text-white hover:bg-[#e27618] disabled:opacity-50'
        disabled={isLoading}
        onClick={handleLogin}
        data-testid={props['data-testid'] ?? 'metaMaskLoginBtn'}
      >
        {isLoading ? 'Connecting...' : loginButtonText}
      </button>
      {error && (
        <p className='mt-1 text-xs text-red-500'>{error}</p>
      )}
    </div>
  );
};
