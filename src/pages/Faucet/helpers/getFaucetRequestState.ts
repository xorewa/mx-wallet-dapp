export const getInitialFaucetRequestDisabled = ({
  recaptchaBypass,
  hasCaptchaSiteKey
}: {
  recaptchaBypass?: boolean;
  hasCaptchaSiteKey: boolean;
}) => !recaptchaBypass && hasCaptchaSiteKey;

export const isFaucetRequestBlocked = ({
  recaptchaBypass,
  hasCaptchaSiteKey,
  isLoading,
  requestDisabled
}: {
  recaptchaBypass?: boolean;
  hasCaptchaSiteKey: boolean;
  isLoading: boolean;
  requestDisabled: boolean;
}) => requestDisabled || isLoading || (!recaptchaBypass && !hasCaptchaSiteKey);
