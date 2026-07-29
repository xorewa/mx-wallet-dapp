import { createCustomToast } from 'lib/sdkDapp';

const DRWA_DENIAL_CODE_PATTERN = /(DRWA_[A-Z0-9_]+)/;
const KNOWN_DRWA_DENIAL_CODES = new Set([
  'DRWA_KYC_REQUIRED',
  'DRWA_AML_BLOCKED',
  'DRWA_JURISDICTION_BLOCKED',
  'DRWA_INVESTOR_CLASS_BLOCKED',
  'DRWA_TOKEN_PAUSED',
  'DRWA_TRANSFER_LOCKED',
  'DRWA_RECEIVE_LOCKED',
  'DRWA_AUDITOR_REQUIRED',
  'DRWA_ASSET_EXPIRED',
  'DRWA_TRAVEL_RULE_REQUIRED',
  'DRWA_SANCTIONS_MATCH',
  'DRWA_WIND_DOWN_ACTIVE',
  'DRWA_COMPLIANCE_STATE_MISSING',
  'DRWA_POLICY_NOT_SYNCED'
]);

const normalizeDrwaMessage = (errorMessage?: string) => {
  if (!errorMessage) {
    return null;
  }

  const denialCodeMatch = errorMessage.match(DRWA_DENIAL_CODE_PATTERN);
  const matchedDenialCode = denialCodeMatch?.[1];
  const denialCode =
    matchedDenialCode && KNOWN_DRWA_DENIAL_CODES.has(matchedDenialCode)
      ? matchedDenialCode
      : undefined;
  if (matchedDenialCode && denialCode === undefined) {
    console.warn('Unknown DRWA denial code observed', matchedDenialCode);
  }
  const normalizedMessage = errorMessage.toLowerCase();
  const isDrwaFailure =
    denialCode !== undefined ||
    normalizedMessage.includes('regulated asset') ||
    normalizedMessage.includes('compliance');

  if (!isDrwaFailure) {
    return null;
  }

  return {
    denialCode,
    message: errorMessage.trim()
  };
};

export const showDrwaFailureToast = (
  sessionId: string | null,
  errorMessage?: string
) => {
  const drwaFailure = normalizeDrwaMessage(errorMessage);

  if (!drwaFailure) {
    return false;
  }

  createCustomToast({
    toastId: `drwaFailure-${sessionId ?? 'unknown-session'}`,
    icon: 'warning',
    iconClassName: 'bg-warning',
    title: 'DRWA transfer denied',
    message: drwaFailure.denialCode ?? drwaFailure.message
  });

  return true;
};
