import { useState } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import {
  featurePageLayoutActionRowClassName,
  featurePageLayoutCancelClassName,
  featurePageLayoutCommitClassName
} from 'components/Layout/FeaturePageLayout';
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
  onCancel: () => void;
}

// Section J: "You'll receive" amount and "Next request" cooldown as a real
// info row (was one sentence), and Request/Cancel as one action row with
// Request naming the actual amount -- fixes the colour inversion where
// Cancel (a plain text-brand link in Faucet.tsx) read as more prominent
// than the real primary action (a grey neutral-800 button here).
export const FaucetScreen = ({
  settings,
  isLoading = false,
  onRequestClick,
  onCancel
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

  // settings.token is always "{amount} {egldLabel}" (faucet.endpoint.ts) --
  // split for the mockup's bold-number/dim-label treatment, not a new data
  // source.
  const [tokenAmount, ...tokenLabelParts] = settings.token.split(' ');
  const tokenLabel = tokenLabelParts.join(' ');

  return (
    <div className='flex flex-col gap-[18px]'>
      <div className='flex items-center justify-between rounded-[8px] border border-canopy-line bg-canopy-bg3 px-4 py-3.5'>
        <div>
          <div className='font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
            You&apos;ll receive
          </div>
          <div
            className='mt-1 text-lg font-medium text-canopy-off'
            data-testid={DataTestIdsEnum.modalSubtitle}
          >
            {tokenAmount}{' '}
            <span className='text-canopy-offDim'>{tokenLabel}</span>
          </div>
        </div>
        <div className='text-right'>
          <div className='font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
            Next request
          </div>
          <div className='mt-1 text-sm text-canopy-offDim'>in 24 hours</div>
        </div>
      </div>

      {requiresCaptcha && sitekey && (
        <div
          className='flex min-h-[78px] items-center justify-center rounded-[8px] border border-neutral-700 bg-neutral-950'
          data-testid={DataTestIdsEnum.captcha}
        >
          <ReCAPTCHA sitekey={sitekey} onChange={onRecaptchaChange} />
        </div>
      )}

      {requiresCaptcha && !hasCaptchaSiteKey && (
        <p className='text-center text-sm text-danger-400'>
          Faucet is enabled, but reCAPTCHA is not configured for this wallet
          build.
        </p>
      )}

      <div className={featurePageLayoutActionRowClassName}>
        <button
          type='button'
          data-testid={DataTestIdsEnum.cancelFaucetBtn}
          onClick={onCancel}
          className={featurePageLayoutCancelClassName}
        >
          Cancel
        </button>
        <button
          type='button'
          data-testid={DataTestIdsEnum.requestFundsButton}
          disabled={isFaucetRequestBlocked({
            recaptchaBypass: settings.recaptchaBypass,
            hasCaptchaSiteKey,
            isLoading,
            requestDisabled
          })}
          id={DataTestIdsEnum.requestFundsButton}
          onClick={handleRequestTokens}
          className={featurePageLayoutCommitClassName}
        >
          {isLoading ? 'Requesting…' : `Request ${settings.token}`}
        </button>
      </div>
    </div>
  );
};
