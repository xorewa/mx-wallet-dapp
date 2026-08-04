export interface StakingHistoryPointType {
  value: number;
  timestamp: number;
}

export interface ChartPoint {
  x: number;
  y: number;
}

export const getChartPoints = (
  history: StakingHistoryPointType[],
  viewWidth = 100,
  viewHeight = 40
): ChartPoint[] => {
  const values = history.map((entry) => entry.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue || 1;
  const timestamps = history.map((entry) => entry.timestamp);
  const minTime = Math.min(...timestamps);
  const maxTime = Math.max(...timestamps);
  const timeRange = maxTime - minTime || 1;

  return history.map((entry) => ({
    x: ((entry.timestamp - minTime) / timeRange) * viewWidth,
    y: viewHeight - ((entry.value - minValue) / valueRange) * viewHeight
  }));
};

export interface StakingDelta {
  change: number;
  percent: number;
  isUp: boolean;
}

export const getStakingDelta = (
  history: StakingHistoryPointType[] | undefined
): StakingDelta | null => {
  if (!history || history.length < 2) {
    return null;
  }

  const first = history[0].value;
  const last = history[history.length - 1].value;
  const change = last - first;
  const percent = first !== 0 ? (change / first) * 100 : 0;

  return { change, percent, isUp: change >= 0 };
};
