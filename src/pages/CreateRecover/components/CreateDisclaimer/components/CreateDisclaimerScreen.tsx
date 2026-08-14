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
    // min-h-full + the action row as the last flex child (instead of an
    // in-flow sibling right after the content) pins Continue/Back to the
    // same position across every step -- content above it grows or shrinks
    // per step, this row doesn't move with it.
    <div className='flex min-h-full w-full flex-col items-center gap-4 pt-2 text-canopy-off'>
      <div className='w-full flex-1'>
        <div className='mb-2 flex w-full flex-col items-start gap-1'>
          <h3 className='text-lg font-medium text-canopy-off'>
            Before you begin
          </h3>
        </div>

        <div className='w-full'>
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
            <p className='text-sm text-canopy-offDim'>
              <FontAwesomeIcon
                icon={faInfoCircle}
                className='text-canopy-gold'
              />{' '}
              Blockchains do not have a “Reset Password” feature. All you get is
              a Secret Phrase - make sure to keep it safe.
            </p>

            <div className='mt-3 flex flex-col gap-3'>
              <label
                htmlFor='check'
                className='flex min-h-[44px] cursor-pointer items-center gap-3 rounded-low border border-canopy-line px-4 py-2.5 text-left transition-colors hover:border-canopy-forest'
              >
                <input
                  type='checkbox'
                  id='check'
                  data-testid={DataTestIdsEnum.check}
                  ref={safetyRef}
                  onChange={handleCheckboxChange}
                  className='h-4 w-4 accent-canopy-forest'
                />

                <span
                  data-testid={DataTestIdsEnum.disclaimerCheck}
                  className='text-sm text-canopy-off'
                >
                  I understand I have to be extra careful to save my secret
                  phrase and backup my private keys. My money will depend on it.
                </span>
              </label>

              <label
                htmlFor='check-testnet'
                className='flex min-h-[44px] cursor-pointer items-center gap-3 rounded-low border border-canopy-line px-4 py-2.5 text-left transition-colors hover:border-canopy-forest'
              >
                <input
                  type='checkbox'
                  id='check-testnet'
                  data-testid={DataTestIdsEnum.checkNetwork}
                  ref={networkRef}
                  onChange={handleNetworkCheckboxChange}
                  className='h-4 w-4 accent-canopy-forest'
                />

                <span className='text-sm text-canopy-off'>
                  I understand that by using this wallet I will be transfering{' '}
                  <>{egldLabel === 'EGLD' ? 'real' : ''}</> <>{egldLabel}</>{' '}
                  tokens.
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
      <div className='flex w-full flex-col items-center gap-3'>
        <Button
          className='w-full rounded-low bg-canopy-forest py-2.5 text-sm font-semibold text-canopy-off hover:bg-canopy-forestDim disabled:cursor-not-allowed disabled:opacity-50'
          data-testid='submitButton'
          disabled={!isValid || !isValidNetwork}
          id='createWalletBtn'
          onClick={disclaimerContinueHandler}
          type='submit'
        >
          Continue
        </Button>

        <div className='flex flex-col items-center justify-center gap-1'>
          <p className='text-sm text-canopy-offDim'>Already have a wallet?</p>
          <MxLink
            className='text-sm text-canopy-gold hover:underline'
            to={RouteNamesEnum.unlock}
          >
            Access it
          </MxLink>
        </div>
      </div>
    </div>
  );
};
