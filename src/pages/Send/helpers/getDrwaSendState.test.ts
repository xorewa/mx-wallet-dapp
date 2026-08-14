import { getDrwaSendState } from './getDrwaSendState';

describe('getDrwaSendState', () => {
  it('does not warn or block non-DRWA tokens', () => {
    expect(
      getDrwaSendState({
        isDrwaToken: false
      })
    ).toEqual({
      notice: '',
      isBlocked: false
    });
  });

  it('warns without blocking active DRWA tokens', () => {
    const result = getDrwaSendState({
      isDrwaToken: true,
      drwaPolicy: {
        regulated: true,
        globalPause: false
      }
    });

    expect(result.isBlocked).toBe(false);
    expect(result.notice).toContain('regulated DRWA token');
  });

  it('blocks globally paused DRWA tokens', () => {
    const result = getDrwaSendState({
      isDrwaToken: true,
      drwaPolicy: {
        regulated: true,
        globalPause: true
      }
    });

    expect(result.isBlocked).toBe(true);
    expect(result.notice).toContain('globally paused');
  });
});
