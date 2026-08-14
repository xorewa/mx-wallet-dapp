import { transformNetworkStakedTotal } from '../transformNetworkStakedTotal';

describe('transformNetworkStakedTotal', () => {
  it('adds base staked value and top-up value as BigInts', () => {
    const result = transformNetworkStakedTotal({
      data: {
        metrics: {
          erd_total_base_staked_value: '1000000000000000000',
          erd_total_top_up_value: '500000000000000000'
        }
      }
    });

    expect(result).toBe('1500000000000000000');
  });

  it('handles values well beyond Number.MAX_SAFE_INTEGER without losing precision', () => {
    // Real-world scale: ~14.5M EGLD * 10^18 denomination is comfortably
    // outside the 2^53 safe-integer range plain `Number` addition would
    // silently corrupt.
    const result = transformNetworkStakedTotal({
      data: {
        metrics: {
          erd_total_base_staked_value: '14000000000000000000000000',
          erd_total_top_up_value: '459596000000000000000000'
        }
      }
    });

    expect(result).toBe('14459596000000000000000000');
    expect(BigInt(result) > BigInt(Number.MAX_SAFE_INTEGER)).toBe(true);
  });

  it('handles a zero top-up value', () => {
    const result = transformNetworkStakedTotal({
      data: {
        metrics: {
          erd_total_base_staked_value: '2500000000000000000000',
          erd_total_top_up_value: '0'
        }
      }
    });

    expect(result).toBe('2500000000000000000000');
  });

  it('handles both values being zero', () => {
    const result = transformNetworkStakedTotal({
      data: {
        metrics: {
          erd_total_base_staked_value: '0',
          erd_total_top_up_value: '0'
        }
      }
    });

    expect(result).toBe('0');
  });
});
