import { act, fireEvent, render, screen } from '@testing-library/react';
import { FileProviderEnum } from 'types/providers';
import { AdvancedOptionsGrid } from '../AdvancedOptionsGrid';

const loginWithProvider = jest.fn();
const navigate = jest.fn();
const preparePasskeyCreation = jest.fn();
let activeNetwork: { id: string; toolsApi?: string };
let loadingType: string | null;
let error: string | null;
jest.mock('react-redux', () => ({
  useSelector: () => ({ activeNetwork })
}));
jest.mock('redux/selectors', () => ({ networkSelector: jest.fn() }));
jest.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
jest.mock('pages/CreateRecover/routes', () => ({
  CreateRecoverRoutesEnum: { recover: '/recover' }
}));
jest.mock('providers/Passkey/PasskeyWalletProvider', () => ({
  isPasskeyAvailable: (network: typeof activeNetwork) =>
    network.id !== 'mainnet' && Boolean(network.toolsApi),
  preparePasskeyCreation: (...args: unknown[]) =>
    preparePasskeyCreation(...args)
}));
jest.mock('../../../hooks', () => ({
  useProviderLogin: () => ({ loginWithProvider, loadingType, error })
}));
beforeEach(() => {
  jest.clearAllMocks();
  activeNetwork = { id: 'devnet', toolsApi: 'https://tools.example.test' };
  loadingType = null;
  error = null;
  loginWithProvider.mockResolvedValue(undefined);
});
const onLoginSuccess = jest.fn();
it('preserves the normal unlock and recovery actions and automatically opens a newly created keystore', () => {
  render(
    <AdvancedOptionsGrid onLoginSuccess={onLoginSuccess} autoOpenKeystore />
  );
  expect(loginWithProvider).toHaveBeenCalledWith(FileProviderEnum.KEYSTORE);
  fireEvent.click(screen.getByTitle('PEM file'));
  expect(loginWithProvider).toHaveBeenLastCalledWith(FileProviderEnum.PEM);
  fireEvent.click(screen.getByTitle('Recover secret phrase'));
  expect(navigate).toHaveBeenCalled();
  fireEvent.click(screen.getByTitle('Passkey'));
  expect(loginWithProvider).toHaveBeenLastCalledWith(FileProviderEnum.PASSKEY);
  expect(preparePasskeyCreation).not.toHaveBeenCalled();
});
it('hides the Mainnet passkey path and disables registration without configured Tools API', () => {
  activeNetwork = { id: 'mainnet' };
  const { rerender } = render(
    <AdvancedOptionsGrid onLoginSuccess={onLoginSuccess} />
  );
  expect(screen.queryByTitle('Passkey')).toBeNull();
  expect(screen.queryByText('Create a passkey wallet')).toBeNull();
  activeNetwork = { id: 'devnet' };
  rerender(<AdvancedOptionsGrid onLoginSuccess={onLoginSuccess} />);
  expect(screen.getByTitle('Passkey')).toHaveProperty('disabled', true);
  expect(screen.queryByText('Create a passkey wallet')).toBeNull();
});
it('creates only an explicitly named wallet, prevents duplicate submissions, clears unused intent and reports login errors', async () => {
  const { rerender } = render(
    <AdvancedOptionsGrid onLoginSuccess={onLoginSuccess} />
  );
  fireEvent.click(screen.getByText('Create a passkey wallet'));
  const name = screen.getByLabelText('Wallet name');
  expect(screen.getByText('Create passkey')).toHaveProperty('disabled', true);
  fireEvent.change(name, { target: { value: '  ' } });
  fireEvent.submit(name.closest('form')!);
  expect(preparePasskeyCreation).not.toHaveBeenCalled();
  fireEvent.change(name, { target: { value: '  Test wallet  ' } });
  let resolve!: () => void;
  loginWithProvider.mockReturnValueOnce(
    new Promise<void>((done) => {
      resolve = done;
    })
  );
  fireEvent.submit(name.closest('form')!);
  fireEvent.submit(name.closest('form')!);
  expect(preparePasskeyCreation).toHaveBeenCalledTimes(1);
  expect(preparePasskeyCreation).toHaveBeenCalledWith('Test wallet');
  expect(loginWithProvider).toHaveBeenCalledTimes(1);
  loadingType = FileProviderEnum.PASSKEY;
  rerender(<AdvancedOptionsGrid onLoginSuccess={onLoginSuccess} />);
  expect(screen.getByText('Connecting…')).toBeTruthy();
  expect(screen.getByText('Create passkey')).toHaveProperty('disabled', true);
  fireEvent.submit(name.closest('form')!);
  expect(loginWithProvider).toHaveBeenCalledTimes(1);
  await act(async () => resolve());
  expect(preparePasskeyCreation).toHaveBeenLastCalledWith();
  loadingType = null;
  error = 'Local fixture login failed';
  rerender(<AdvancedOptionsGrid onLoginSuccess={onLoginSuccess} />);
  expect(screen.getByRole('alert').textContent).toBe(error);
  fireEvent.click(screen.getByText('Create a passkey wallet'));
  expect(screen.queryByLabelText('Wallet name')).toBeNull();
});
