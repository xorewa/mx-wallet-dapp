import { useState } from 'react';
// Lazy-loaded to avoid @noble/hashes resolution issues in Vite build

interface PasskeyLoginButtonPropsType {
  loginButtonText?: string;
  callbackRoute?: string;
  nativeAuth?: boolean;
  onLoginRedirect?: () => void;
  token?: string;
  className?: string;
  'data-testid'?: string;
  passkeyServiceUrl?: string;
}

export const PasskeyLoginButton = ({
  loginButtonText = 'Passkey',
  callbackRoute,
  onLoginRedirect,
  token,
  className = '',
  passkeyServiceUrl,
  ...props
}: PasskeyLoginButtonPropsType) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check WebAuthn support
  const isPasskeySupported = typeof window !== 'undefined' &&
    'credentials' in navigator &&
    typeof window.PublicKeyCredential !== 'undefined';

  const handleLogin = async () => {
    if (!isPasskeySupported) {
      setError('Passkeys are not supported in this browser');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { PasskeyProvider } = await import('@multiversx/sdk-passkey-provider');
      const provider = PasskeyProvider.getInstance();
      if (passkeyServiceUrl) {
        provider.setPasskeyServiceUrl(passkeyServiceUrl);
      }
      await provider.init();
      await provider.login({ token });

      if (onLoginRedirect) {
        onLoginRedirect();
      } else if (callbackRoute) {
        window.location.href = callbackRoute;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Passkey login failed');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isPasskeySupported) {
    return null; // V1 constraint: don't show unsupported providers
  }

  return (
    <div className={className}>
      <button
        type='button'
        className='inline-block w-full rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50'
        disabled={isLoading}
        onClick={handleLogin}
        data-testid={props['data-testid'] ?? 'passkeyLoginBtn'}
      >
        {isLoading ? 'Connecting...' : loginButtonText}
      </button>
      {error && (
        <p className='mt-1 text-xs text-red-500'>{error}</p>
      )}
    </div>
  );
};
