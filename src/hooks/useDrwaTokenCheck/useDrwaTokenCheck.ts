import { DrwaTokenType } from 'types';

export const useDrwaTokenCheck = (token: DrwaTokenType | undefined) => {
  const isDrwaToken = Boolean(token?.drwa?.regulated);
  const isGloballyPaused = Boolean(token?.drwa?.globalPause);

  return {
    isDrwaToken,
    isGloballyPaused,
    drwaPolicy: token?.drwa
  };
};
