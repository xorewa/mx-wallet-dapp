import { faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from 'components/Button';
import { MxLink } from 'components/MxLink';
import { getEgldLabel } from 'lib/sdkDapp';
import { DataTestIdsEnum } from 'localConstants';
import { RouteNamesEnum } from 'localConstants/routes';
import { isChromeIOS } from '../../../helpers';
import { CreateDisclaimerReturnType } from '../hooks';

export const CreateDisclaimerScreen = ({
  handleNetworkCheckboxChange,
  handleCheckboxChange,
  disclaimerContinueHandler,
  isValid,
  safetyRef,
  networkRef,
  isValidNetwork
}: CreateDisclaimerReturnType) => {
  const egldLabel = getEgldLabel();

  return (
    <div className='flex flex-col items-center gap-4 pt-2 text-neutral-300'>
      <div className='mb-6 w-full'>
        {isChromeIOS() && (
          <div className='p-2 border rounded border-warning bg-warning-light mb-spacer mx-sm-5'>
            <p className='body-color m-0'>
              Due to a{' '}
              <a
                href='https://groups.google.com/a/chromium.org/g/chromium-html5/c/RKQ0ZJIj7c4?pli=1'
                rel='noopener noreferrer nofollow'
                target='_blank'
              >
                Chrome bug
              </a>{' '}
              there are issues with creating a new wallet using Chrome on iOS.
              Please use Safari to create the new wallet and then you can
              continue using it in Chrome.
            </p>
          </div>
        )}

        <div>
          <p className='text-sm text-neutral-400'>
            <FontAwesomeIcon icon={faInfoCircle} className='text-brand' />{' '}
            Blockchains do not have a “Reset Password” feature. All you get is a
            Secret Phrase - make sure to keep it safe.
          </p>

          <div className='mt-3 flex flex-col gap-3'>
            <div className='flex items-start gap-2 text-left'>
              <input
                type='checkbox'
                id='check'
                data-testid={DataTestIdsEnum.check}
                ref={safetyRef}
                onChange={handleCheckboxChange}
                className='mt-1'
              />

              <label
                htmlFor='check'
                data-testid={DataTestIdsEnum.disclaimerCheck}
                className='text-sm text-neutral-300'
              >
                I understand I have to be extra careful to save my secret phrase
                and backup my private keys. My money will depend on it.
              </label>
            </div>

            <div className='flex items-start gap-2 text-left'>
              <input
                type='checkbox'
                id='check-testnet'
                data-testid={DataTestIdsEnum.checkNetwork}
                ref={networkRef}
                onChange={handleNetworkCheckboxChange}
                className='mt-1'
              />

              <label
                htmlFor='check-testnet'
                className='text-sm text-neutral-300'
              >
                I understand that by using this wallet I will be transfering{' '}
                <>{egldLabel === 'EGLD' ? 'real' : ''}</> <>{egldLabel}</>{' '}
                tokens.
              </label>
            </div>
          </div>
        </div>
      </div>

      <Button
        className='w-full rounded-low bg-brand py-2.5 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50'
        data-testid='submitButton'
        disabled={!isValid || !isValidNetwork}
        id='createWalletBtn'
        onClick={disclaimerContinueHandler}
        type='submit'
      >
        Continue
      </Button>

      <div className='flex flex-col items-center justify-center mt-1 gap-1'>
        <p className='text-sm text-neutral-400'>Already have a wallet?</p>
        <MxLink
          className='text-sm text-brand hover:underline'
          to={RouteNamesEnum.unlock}
        >
          Access it
        </MxLink>
      </div>
    </div>
  );
};
