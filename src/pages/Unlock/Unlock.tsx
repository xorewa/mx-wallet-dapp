import { useEffect } from 'react';
import { UnlockPanelManager } from '@multiversx/sdk-dapp/out/managers/UnlockPanelManager/UnlockPanelManager';
import { ProviderFactory } from '@multiversx/sdk-dapp/out/providers/ProviderFactory';
import { ProviderTypeEnum } from '@multiversx/sdk-dapp/out/providers/types/providerFactory.types';
import { MxLink } from 'components';
import { DataTestIdsEnum } from 'localConstants';
import { AuthRedirectWrapper } from 'wrappers';
import { Keystore, Pem } from './components';
import { useUnlockRedirect } from './hooks';
import { CreateRecoverRoutesEnum } from '../CreateRecover/routes';

export const Unlock = () => {
  const onUnlockRedirect = useUnlockRedirect();

  // v5 unlock panel (M2.3): one side-panel renders all social/wallet providers.
  // The full login handler creates the provider via ProviderFactory and runs v5 login;
  // the framework persists the session (nativeAuth token flow) from login()'s result.
  useEffect(() => {
    const unlockManager = UnlockPanelManager.init({
      loginHandler: async ({ type, anchor }) => {
        const provider = await ProviderFactory.create({ type, anchor });
        await provider?.login();
        onUnlockRedirect();
      },
      // Show all built-in providers; keystore/PEM (fileLogin) is a custom provider
      // surfaced separately below (its modal collects the file before login).
      allowedProviders: [
        ProviderTypeEnum.extension,
        ProviderTypeEnum.walletConnect,
        ProviderTypeEnum.ledger,
        ProviderTypeEnum.metamask,
        ProviderTypeEnum.crossWindow
      ],
      onClose: async () => undefined
    });

    unlockManager.openUnlockPanel();
  }, []);

  const openUnlockPanel = async () => {
    await UnlockPanelManager.getInstance().openUnlockPanel();
  };

  return (
    <AuthRedirectWrapper requireAuth={false}>
      <div className='flex justify-center items-center'>
        <div
          className='flex flex-col p-6 items-center justify-center gap-4 rounded-xl bg-[#f6f8fa]'
          data-testid={DataTestIdsEnum.unlockPage}
        >
          <div className='flex flex-col items-center gap-1'>
            <h2 className='text-2xl'>Login</h2>

            <p className='text-center text-gray-400'>Choose a login method</p>
          </div>

          <div className='flex flex-col md:flex-row'>
            <button
              type='button'
              data-testid='unlockPanelBtn'
              className='text-blue-400 underline decoration-dotted hover:decoration-solid'
              onClick={openUnlockPanel}
            >
              Wallet Connect / Extension / Ledger
            </button>

            <Pem />
            <Keystore />
          </div>
          <div className='flex flex-col items-center justify-center mt-1 gap-1'>
            <p className='text-center text-gray-400'>Don't have a wallet?</p>
            <div className='flex flex-col md:flex-row md:gap-4 items-center justify-center'>
              <MxLink
                className='text-blue-400 underline decoration-dotted hover:decoration-solid'
                data-testid={DataTestIdsEnum.createWalletBtn}
                to={CreateRecoverRoutesEnum.create}
              >
                Create
              </MxLink>
              <MxLink
                className='text-blue-400 underline decoration-dotted hover:decoration-solid'
                data-testid={DataTestIdsEnum.recoverWalletBtn}
                to={CreateRecoverRoutesEnum.recover}
              >
                Recover
              </MxLink>
            </div>
          </div>
        </div>
      </div>
    </AuthRedirectWrapper>
  );
};
