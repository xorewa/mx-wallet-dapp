import { DrwaTokenPolicyType } from 'types';

export const getDrwaSendState = ({
  isDrwaToken,
  drwaPolicy
}: {
  isDrwaToken: boolean;
  drwaPolicy?: DrwaTokenPolicyType;
}) => {
  if (!isDrwaToken || !drwaPolicy) {
    return {
      notice: '',
      isBlocked: false
    };
  }

  if (drwaPolicy.globalPause) {
    return {
      notice:
        'This DRWA token is globally paused by its compliance policy. Transfers are blocked until the pause is lifted.',
      isBlocked: true
    };
  }

  return {
    notice:
      'This is a regulated DRWA token. The transaction can still be denied by on-chain compliance checks.',
    isBlocked: false
  };
};
