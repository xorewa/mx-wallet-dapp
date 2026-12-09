import { act, fireEvent, render, screen } from '@testing-library/react';
import { Address, Transaction } from 'lib/sdkCore';
import { SetGuardian } from 'pages/SetGuardian/SetGuardian';
import { Guardian } from '../Guardian';

const address = Address.newFromHex('11'.repeat(32)).toBech32();
const guardian = Address.newFromHex('22'.repeat(32)).toBech32();
const pending = Address.newFromHex('33'.repeat(32)).toBech32();
const serviceId = 'localGuardian';
const apiAddress = 'http://localhost:3000';
const send = jest.fn();
const navigate = jest.fn();
const register = jest.fn();
const verify = jest.fn();
const create = jest.fn();
const auth = jest.fn();
const setTransformer = jest.fn();
let account: {
  isGuarded?: boolean;
  activeGuardianAddress?: string;
  activeGuardianServiceUid?: string;
  pendingGuardianAddress?: string;
  pendingGuardianServiceUid?: string;
  pendingGuardianActivationEpoch?: number;
} = {};
let epoch: number | undefined;
let guardianServiceUrl: string | undefined;
let delayed: boolean | undefined;
let transactionStatus = 'idle';
jest.mock('lib/sdkDapp', () => ({
  useGetAccount: () => ({ address }),
  useGetAccountInfo: () => ({ account }),
  useGetNetworkConfig: () => ({ network: { chainId: 'local' } }),
  refreshNativeAuthTokenLogin: () => auth(),
  getDefaultNativeAuthConfig: () => ({ apiAddress }),
  setNativeAuthConfig: jest.fn()
}));
jest.mock('redux/endpoints', () => ({
  useGetNetworkStatsQuery: () => ({
    data: epoch === undefined ? undefined : { epoch }
  })
}));
jest.mock('react-redux', () => ({
  useSelector: () => ({
    activeNetwork: {
      apiAddress,
      id: 'local',
      guardianServiceUrl,
      guardianServiceId: serviceId
    }
  })
}));
jest.mock('redux/selectors', () => ({ networkSelector: jest.fn() }));
jest.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ state: { delayed } })
}));
jest.mock('hooks', () => ({
  useSendTransactions: () => ({ sendTransactions: send, transactionStatus })
}));
jest.mock('wrappers', () => ({
  AuthRedirectWrapper: ({ children }: { children: React.ReactNode }) => children
}));
jest.mock('components/NetworkSwitcher/hooks/useSignMessage', () => ({
  useSignMessage: () => jest.fn()
}));
jest.mock('components/AxiosInterceptor/helpers', () => ({
  useSetNativeAuthInterceptors: () => ({
    setNativeAuthTokenInterceptors: jest.fn()
  })
}));
jest.mock('lib/sdkGuardiansProvider', () => ({
  GuardianProviderFactory: {
    createProvider: (...args: unknown[]) => create(...args),
    setRequestTransformer: (...args: unknown[]) => setTransformer(...args)
  }
}));

beforeEach(() => {
  jest.resetAllMocks();
  account = {};
  epoch = 10;
  guardianServiceUrl = 'https://guardian.example.test';
  delayed = undefined;
  transactionStatus = 'idle';
  send.mockResolvedValue('session');
  auth.mockResolvedValue('synthetic-auth');
  create.mockResolvedValue({ registerGuardian: register, verifyCode: verify });
  register.mockResolvedValue({
    guardianAddress: pending,
    otp: {
      host: 'totp',
      issuer: 'Test',
      account: 'test',
      secret: 'SYNTHETIC',
      algorithm: 'SHA1',
      digits: 6,
      period: 30
    }
  });
  verify.mockResolvedValue(true);
});
const txData = () =>
  Buffer.from((send.mock.calls[0][0][0] as Transaction).data).toString();
it('shows network availability, initial setup and a cooldown until activation', async () => {
  guardianServiceUrl = undefined;
  const { rerender } = render(<Guardian />);
  expect(screen.getByText(/isn't available/)).toBeTruthy();
  guardianServiceUrl = 'https://guardian.example.test';
  rerender(<Guardian />);
  fireEvent.click(screen.getByText('Add a guardian'));
  expect(navigate).toHaveBeenCalled();
  account = {
    pendingGuardianAddress: pending,
    pendingGuardianActivationEpoch: 20
  };
  rerender(<Guardian />);
  expect(screen.getByText('Pending activation')).toBeTruthy();
  expect(screen.getByText('Activate guardian')).toHaveProperty(
    'disabled',
    true
  );
  epoch = 20;
  rerender(<Guardian />);
  expect(screen.getByText('Ready to activate')).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByText('Activate guardian')));
  expect(txData()).toBe('GuardAccount');
});
it('allows immediate or delayed replacement with the current guardian still protected and supports immediate removal', async () => {
  account = {
    isGuarded: true,
    activeGuardianAddress: guardian,
    activeGuardianServiceUid: serviceId
  };
  render(<Guardian />);
  expect(screen.getByText('Protected')).toBeTruthy();
  fireEvent.click(screen.getByText('Replace guardian'));
  expect(navigate.mock.calls[0][1].state.delayed).toBe(true);
  fireEvent.click(screen.getByText('Change guardian immediately'));
  expect(navigate.mock.calls[1][1].state.delayed).toBe(false);
  await act(async () => fireEvent.click(screen.getByText('Remove guardian')));
  expect(txData()).toBe('UnGuardAccount');
  expect(send.mock.calls[0]).toHaveLength(1);
});
it.each(['confirm', 'cancel'] as const)(
  'reviews and co-signs a pending guardian %s without delaying',
  async (action) => {
    account = {
      isGuarded: true,
      activeGuardianAddress: guardian,
      activeGuardianServiceUid: serviceId,
      pendingGuardianAddress: pending,
      pendingGuardianServiceUid: serviceId,
      pendingGuardianActivationEpoch: 20
    };
    render(<Guardian />);
    fireEvent.click(
      screen.getByText(
        action === 'confirm' ? 'Confirm Change' : 'Cancel Change'
      )
    );
    expect(send).not.toHaveBeenCalled();
    await act(async () =>
      fireEvent.click(screen.getByText('Review and sign guardian change'))
    );
    expect(txData()).toBe(
      'SetGuardian@' +
        Address.newFromBech32(
          action === 'confirm' ? pending : guardian
        ).toHex() +
        '@' +
        Buffer.from(serviceId).toString('hex')
    );
    expect(send.mock.calls[0]).toHaveLength(1);
  }
);
it('rejects unavailable guardian details and a stale pending review', async () => {
  account = {
    isGuarded: true,
    activeGuardianAddress: guardian,
    pendingGuardianAddress: pending,
    pendingGuardianActivationEpoch: 20
  };
  const { rerender } = render(<Guardian />);
  fireEvent.click(screen.getByText('Confirm Change'));
  expect(screen.getByRole('alert').textContent).toContain('unavailable');
  account.pendingGuardianServiceUid = serviceId;
  rerender(<Guardian />);
  fireEvent.click(screen.getByText('Confirm Change'));
  account.pendingGuardianAddress = guardian;
  rerender(<Guardian />);
  await act(async () =>
    fireEvent.click(screen.getByText('Review and sign guardian change'))
  );
  expect(screen.getByRole('alert').textContent).toContain('changed');
  expect(send).not.toHaveBeenCalled();
});
it.each([true, false])(
  'registers, verifies a new authenticator and prepares the correct delayed=%s nomination',
  async (isDelayed) => {
    account = {
      isGuarded: true,
      activeGuardianAddress: guardian,
      activeGuardianServiceUid: serviceId
    };
    delayed = isDelayed;
    render(<SetGuardian />);
    await act(async () => {});
    expect(create).toHaveBeenCalledWith({
      address,
      apiAddress,
      networkId: 'local'
    });
    expect(register).toHaveBeenCalledWith({ tag: 'wallet' });
    const code = screen.getByPlaceholderText('6-digit code');
    fireEvent.change(code, { target: { value: '123' } });
    expect(screen.getByText('Verify code')).toHaveProperty('disabled', true);
    fireEvent.change(code, { target: { value: '123456' } });
    verify.mockRejectedValueOnce(new Error('invalid'));
    await act(async () => fireEvent.click(screen.getByText('Verify code')));
    expect(screen.getByText(/Incorrect code/)).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByText('Verify code')));
    expect(verify).toHaveBeenLastCalledWith({
      code: '123456',
      guardian: pending
    });
    expect(auth).toHaveBeenCalledTimes(3);
    await act(async () => fireEvent.click(screen.getByText('Set guardian')));
    expect(txData()).toBe(
      'SetGuardian@' +
        Address.newFromBech32(pending).toHex() +
        '@' +
        Buffer.from(serviceId).toString('hex')
    );
    expect(send.mock.calls[0][1]).toEqual(
      isDelayed ? { delayedGuardianRegistration: true } : undefined
    );
  }
);
it('does not register over an existing pending guardian or with missing authentication', async () => {
  account = { pendingGuardianAddress: pending };
  const { unmount } = render(<SetGuardian />);
  expect(screen.getByText(/already pending/)).toBeTruthy();
  expect(register).not.toHaveBeenCalled();
  unmount();
  account = {};
  auth.mockResolvedValue(null);
  render(<SetGuardian />);
  await act(async () => {});
  expect(screen.getByText(/Could not reach/)).toBeTruthy();
  expect(register).not.toHaveBeenCalled();
});
it('requires configured service, preserves an existing active guardian, and stops on invalid authenticator settings', async () => {
  guardianServiceUrl = undefined;
  const first = render(<SetGuardian />);
  expect(screen.getByText(/Guardian is not available/)).toBeTruthy();
  first.unmount();
  guardianServiceUrl = 'https://guardian.example.test';
  account = { activeGuardianAddress: guardian };
  const second = render(<SetGuardian />);
  expect(screen.getByText(/already set and ready/)).toBeTruthy();
  second.unmount();
  account = {};
  register.mockResolvedValueOnce({
    guardianAddress: pending,
    otp: { digits: 4 }
  });
  render(<SetGuardian />);
  await act(async () => {});
  expect(screen.getByText(/Could not reach/)).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
});
it('does not register after leaving the page while authentication is pending', async () => {
  let resolve!: (value: string) => void;
  auth.mockReturnValueOnce(
    new Promise<string>((done) => {
      resolve = done;
    })
  );
  const { unmount } = render(<SetGuardian />);
  unmount();
  await act(async () => resolve('synthetic-auth'));
  expect(register).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();
});
it('retries a cancelled guarded change and can dismiss the pending review', async () => {
  account = {
    isGuarded: true,
    activeGuardianAddress: guardian,
    activeGuardianServiceUid: serviceId,
    pendingGuardianAddress: pending,
    pendingGuardianServiceUid: serviceId,
    pendingGuardianActivationEpoch: 20
  };
  render(<Guardian />);
  fireEvent.click(screen.getByText('Confirm Change'));
  send.mockResolvedValueOnce(null);
  await act(async () =>
    fireEvent.click(screen.getByText('Review and sign guardian change'))
  );
  expect(screen.getByRole('alert').textContent).toContain('not submitted');
  send.mockRejectedValueOnce(new Error('offline'));
  await act(async () =>
    fireEvent.click(screen.getByText('Review and sign guardian change'))
  );
  expect(screen.getByRole('alert').textContent).toContain('Could not prepare');
  fireEvent.click(screen.getByText('Back'));
  expect(screen.queryByText('Review and sign guardian change')).toBeNull();
});
it('surfaces failed registration submission and safely retries', async () => {
  render(<SetGuardian />);
  await act(async () => {});
  const transformer = setTransformer.mock.calls[0][0];
  expect(transformer({ headers: {} })).toEqual({
    headers: { Authorization: 'Bearer synthetic-auth' }
  });
  fireEvent.change(screen.getByPlaceholderText('6-digit code'), {
    target: { value: '123456' }
  });
  await act(async () => fireEvent.click(screen.getByText('Verify code')));
  send.mockResolvedValueOnce(null);
  await act(async () => fireEvent.click(screen.getByText('Set guardian')));
  expect(screen.getByRole('alert').textContent).toContain('not submitted');
  send.mockRejectedValueOnce(new Error('offline'));
  await act(async () => fireEvent.click(screen.getByText('Set guardian')));
  expect(screen.getByRole('alert').textContent).toContain('Could not prepare');
});
