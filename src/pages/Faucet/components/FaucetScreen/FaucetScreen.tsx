import { useState } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { Button } from 'components/Button';
import { DataTestIdsEnum } from 'localConstants';
import { FaucetSettingsReturnType } from 'redux/endpoints';
import {
  getInitialFaucetRequestDisabled,
  isFaucetRequestBlocked
} from '../../helpers/getFaucetRequestState';

const sitekey = import.meta.env.VITE_APP_GOOGLE_RECAPTCHA_KEY;

export interface FaucetScreenPropsType {
  settings: FaucetSettingsReturnType;
  isLoading?: boolean;
  onRequestClick: (captcha: string) => void;
}

export const FaucetScreen = ({
  settings,
  isLoading = false,
  onRequestClick
}: FaucetScreenPropsType) => {
  const [captcha, setCaptcha] = useState('');
  const requiresCaptcha = !settings.recaptchaBypass;
  const hasCaptchaSiteKey = Boolean(sitekey);
  const [requestDisabled, setRequestDisabled] = useState(() =>
    getInitialFaucetRequestDisabled({
      recaptchaBypass: settings.recaptchaBypass,
      hasCaptchaSiteKey
    })
  );

  const onRecaptchaChange = (value: string | null) => {
    setRequestDisabled(!value);

    if (value) {
      setCaptcha(value);
    }
  };

  const handleRequestTokens = () => {
    onRequestClick(captcha);
  };

  return (
    <div className='flex flex-col items-center pb-5'>
      <p
        className='text-sm text-neutral-500 mb-10 text-center'
        data-testid={DataTestIdsEnum.modalSubtitle}
      >
        You can request {settings.token} every 24 hours
      </p>

      {requiresCaptcha && sitekey && (
        <div className='mb-10' data-testid={DataTestIdsEnum.captcha}>
          <ReCAPTCHA sitekey={sitekey} onChange={onRecaptchaChange} />
        </div>
      )}

      {requiresCaptcha && !hasCaptchaSiteKey && (
        <p className='mb-10 max-w-sm text-sm text-danger-400 text-center'>
          Faucet is enabled, but reCAPTCHA is not configured for this wallet
          build.
        </p>
      )}

      <Button
        data-testid={DataTestIdsEnum.requestFundsButton}
        disabled={isFaucetRequestBlocked({
          recaptchaBypass: settings.recaptchaBypass,
          hasCaptchaSiteKey,
          isLoading,
          requestDisabled
        })}
        id={DataTestIdsEnum.requestFundsButton}
        onClick={handleRequestTokens}
        className='rounded-low bg-neutral-800 px-6 py-2.5 text-sm font-semibold text-neutral-200 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50'
      >
        {isLoading ? 'Requesting...' : 'Request Tokens'}
      </Button>
    </div>
  );
};
