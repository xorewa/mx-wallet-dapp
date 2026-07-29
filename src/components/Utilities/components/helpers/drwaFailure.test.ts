import { createCustomToast } from 'lib/sdkDapp';
import { showDrwaFailureToast } from './drwaFailure';

jest.mock('lib/sdkDapp', () => ({
  createCustomToast: jest.fn()
}));

describe('showDrwaFailureToast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a DRWA-specific toast when a denial code is present', () => {
    const created = showDrwaFailureToast(
      'session-1',
      'execution failed: DRWA_KYC_REQUIRED'
    );

    expect(created).toBe(true);
    expect(createCustomToast).toHaveBeenCalledWith(
      expect.objectContaining({
        toastId: 'drwaFailure-session-1',
        title: 'DRWA transfer denied',
        message: 'DRWA_KYC_REQUIRED'
      })
    );
  });

  it('ignores non-DRWA failures', () => {
    const created = showDrwaFailureToast('session-1', 'insufficient funds');

    expect(created).toBe(false);
    expect(createCustomToast).not.toHaveBeenCalled();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('does not promote unknown DRWA-prefixed identifiers to canonical denial codes', () => {
    const created = showDrwaFailureToast(
      'session-1',
      'execution failed: DRWA_NOT_A_REAL_CODE'
    );

    expect(created).toBe(false);
    expect(createCustomToast).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith(
      'Unknown DRWA denial code observed',
      'DRWA_NOT_A_REAL_CODE'
    );
  });

  it('keeps generic regulated-asset failures visible without trusting unknown codes', () => {
    const created = showDrwaFailureToast(
      'session-1',
      'regulated asset transfer failed: DRWA_NOT_A_REAL_CODE'
    );

    expect(created).toBe(true);
    expect(createCustomToast).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'regulated asset transfer failed: DRWA_NOT_A_REAL_CODE'
      })
    );
    expect(console.warn).toHaveBeenCalledWith(
      'Unknown DRWA denial code observed',
      'DRWA_NOT_A_REAL_CODE'
    );
  });
});
