import { useState } from 'react';
import { ProviderFactory, ProviderType } from 'lib/sdkDapp';

export const useProviderLogin = (onLoginSuccess: () => void) => {
  const [loadingType, setLoadingType] = useState<ProviderType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loginWithProvider = async (
    type: ProviderType,
    anchor?: HTMLElement
  ) => {
    setError(null);
    setLoadingType(type);

    try {
      const provider = await ProviderFactory.create({ type, anchor });
      await provider.init();
      const result = await provider.login();

      if (result) {
        onLoginSuccess();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setLoadingType(null);
    }
  };

  return { loginWithProvider, loadingType, error };
};
