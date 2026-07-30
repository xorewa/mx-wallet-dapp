import { useEffect, useState } from 'react';
import { FeaturePageLayout } from 'components/Layout';
import { DataTestIdsEnum } from 'localConstants';

export interface FaucetCooldownPropsType {
  initialSeconds: number;
  token: string;
  onComplete: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

const formatRemaining = (totalSeconds: number): string => {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '00:00';
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
};

export const FaucetCooldown = ({
  initialSeconds,
  token,
  onComplete
}: FaucetCooldownPropsType) => {
  // Coerce to a finite number so a numeric string ('593') or NaN can't break
  // the countdown.
  const [remaining, setRemaining] = useState(() => {
    const n = Number(initialSeconds);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  });

  useEffect(() => {
    if (remaining <= 0) {
      onComplete();
      return;
    }

    const intervalId = setInterval(() => {
      setRemaining((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [remaining, onComplete]);

  return (
    <FeaturePageLayout title='Faucet Cooldown'>
      <div className='flex flex-col items-center pb-5'>
        <p className='text-sm text-neutral-500 mb-2 text-center'>
          Funds already received. You can request {token} again in:
        </p>
        <p
          className='text-4xl font-bold text-neutral-100 mb-5 tabular-nums'
          data-testid={DataTestIdsEnum.faucetErrorMessage}
        >
          {formatRemaining(remaining)}
        </p>
      </div>
    </FeaturePageLayout>
  );
};
