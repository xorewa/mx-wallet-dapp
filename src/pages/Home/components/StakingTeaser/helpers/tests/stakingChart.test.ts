import { getChartPoints, getStakingDelta } from '../stakingChart';

// Real 7-day totalStaked series pulled live from
// https://tools.multiversx.com/growth-api/explorer/widgets/staking on
// 2026-08-01 (see Architectures/mx_Wallet_Reference_Parity_Architecture-V3.md
// §11) -- the delta this produces (-28,080 / -0.19%) is the exact figure
// independently confirmed against the live reference's own displayed value,
// not an invented fixture.
const REAL_7D_HISTORY = [
  { value: 14485799, timestamp: 1784937600 },
  { value: 14491240, timestamp: 1785024000 },
  { value: 14496087, timestamp: 1785110400 },
  { value: 14501094, timestamp: 1785196800 },
  { value: 14502775, timestamp: 1785283200 },
  { value: 14499559, timestamp: 1785369600 },
  { value: 14457719, timestamp: 1785456000 }
];

describe('getStakingDelta', () => {
  it('matches the real reference-confirmed delta for the 7-day series', () => {
    const delta = getStakingDelta(REAL_7D_HISTORY);

    expect(delta).not.toBeNull();
    expect(delta?.change).toBe(-28080);
    expect(delta?.percent).toBeCloseTo(-0.1938, 3);
    expect(delta?.isUp).toBe(false);
  });

  it('reports isUp true and a positive change for an ascending series', () => {
    const delta = getStakingDelta([
      { value: 100, timestamp: 0 },
      { value: 150, timestamp: 1 }
    ]);

    expect(delta).toEqual({ change: 50, percent: 50, isUp: true });
  });

  it('treats a zero change as isUp (matches the reference: down arrow only on negative change)', () => {
    const delta = getStakingDelta([
      { value: 100, timestamp: 0 },
      { value: 100, timestamp: 1 }
    ]);

    expect(delta).toEqual({ change: 0, percent: 0, isUp: true });
  });

  it('returns null for a single-point history', () => {
    expect(getStakingDelta([{ value: 100, timestamp: 0 }])).toBeNull();
  });

  it('returns null for an empty history', () => {
    expect(getStakingDelta([])).toBeNull();
  });

  it('returns null for undefined history', () => {
    expect(getStakingDelta(undefined)).toBeNull();
  });

  it('does not divide by zero when the first value is zero', () => {
    const delta = getStakingDelta([
      { value: 0, timestamp: 0 },
      { value: 10, timestamp: 1 }
    ]);

    expect(delta?.percent).toBe(0);
    expect(delta?.change).toBe(10);
  });
});

describe('getChartPoints', () => {
  it('maps the real 7-day series into a monotonically increasing x axis within the view box', () => {
    const points = getChartPoints(REAL_7D_HISTORY, 100, 40);

    expect(points).toHaveLength(REAL_7D_HISTORY.length);
    expect(points[0].x).toBe(0);
    expect(points[points.length - 1].x).toBe(100);
    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(100);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(40);
    }
    // x strictly increasing since timestamps are strictly increasing.
    for (let i = 1; i < points.length; i++) {
      expect(points[i].x).toBeGreaterThan(points[i - 1].x);
    }
  });

  it('places the highest value at y=0 (top) and the lowest at y=viewHeight (bottom)', () => {
    const points = getChartPoints(
      [
        { value: 10, timestamp: 0 },
        { value: 30, timestamp: 1 },
        { value: 20, timestamp: 2 }
      ],
      100,
      40
    );

    expect(points[1].y).toBe(0); // highest value (30) -> top
    expect(points[0].y).toBe(40); // lowest value (10) -> bottom
  });

  it('does not divide by zero when every value is identical (flat line)', () => {
    const points = getChartPoints(
      [
        { value: 5, timestamp: 0 },
        { value: 5, timestamp: 1 },
        { value: 5, timestamp: 2 }
      ],
      100,
      40
    );

    for (const point of points) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
  });

  it('does not divide by zero when every timestamp is identical', () => {
    const points = getChartPoints(
      [
        { value: 1, timestamp: 1000 },
        { value: 2, timestamp: 1000 }
      ],
      100,
      40
    );

    for (const point of points) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
  });
});
