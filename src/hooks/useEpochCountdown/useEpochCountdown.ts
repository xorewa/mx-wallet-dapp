import { useEffect, useState } from 'react';
import { useGetNetworkStatsQuery } from 'redux/endpoints';

// Staking rewards (legacy delegation, staking-provider delegation, and
// validator node rewards) are all distributed once per epoch — the
// countdown is derived from real network stats (rounds remaining × round
// duration) rather than a dedicated "time to next batch" endpoint, since
// none exists.
export const useEpochCountdown = () => {
  const { data: stats } = useGetNetworkStatsQuery();
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    if (!stats) {
      return;
    }

    const msUntilNextEpoch =
      (stats.roundsPerEpoch - stats.roundsPassed) * stats.refreshRate;
    const deadline = Date.now() + msUntilNextEpoch;

    setRemainingMs(msUntilNextEpoch);

    const interval = setInterval(() => {
      setRemainingMs(Math.max(0, deadline - Date.now()));
    }, 1000);

    return () => clearInterval(interval);
  }, [stats]);

  if (remainingMs === null) {
    return null;
  }

  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0')
  };
};
