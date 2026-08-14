import {
  getInitialFaucetRequestDisabled,
  isFaucetRequestBlocked
} from './getFaucetRequestState';

describe('getFaucetRequestState', () => {
  it('starts disabled when captcha is required and the site key is available', () => {
    expect(
      getInitialFaucetRequestDisabled({
        recaptchaBypass: false,
        hasCaptchaSiteKey: true
      })
    ).toBe(true);
  });

  it('starts enabled when recaptcha is bypassed', () => {
    expect(
      getInitialFaucetRequestDisabled({
        recaptchaBypass: true,
        hasCaptchaSiteKey: true
      })
    ).toBe(false);
  });

  it('blocks requests while loading', () => {
    expect(
      isFaucetRequestBlocked({
        recaptchaBypass: true,
        hasCaptchaSiteKey: true,
        isLoading: true,
        requestDisabled: false
      })
    ).toBe(true);
  });

  it('blocks requests when captcha is required but wallet config has no site key', () => {
    expect(
      isFaucetRequestBlocked({
        recaptchaBypass: false,
        hasCaptchaSiteKey: false,
        isLoading: false,
        requestDisabled: false
      })
    ).toBe(true);
  });

  it('allows requests when bypass is enabled and the request is idle', () => {
    expect(
      isFaucetRequestBlocked({
        recaptchaBypass: true,
        hasCaptchaSiteKey: false,
        isLoading: false,
        requestDisabled: false
      })
    ).toBe(false);
  });
});
