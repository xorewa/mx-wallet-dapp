import { act, renderHook } from '@testing-library/react';
import { Mnemonic, Transaction, UserSigner } from 'lib/sdkCore';
import { useSignWithRedirect } from '../useSignWithRedirect';

const sender = new UserSigner(Mnemonic.generate().deriveKey()).getAddress();
const other = new UserSigner(Mnemonic.generate().deriveKey()).getAddress();
const mockAddress = sender.toBech32();
const mockDispatch = jest.fn();
const mockReplyCancelled = jest.fn();
const mockCheckSender = jest.fn();
const mockGetAccount = jest.fn();
let mockSignedTransactions: Transaction[] | null;
let mockTxErrors: Record<string, string>;

jest.mock('localConstants', () =>
  jest.requireActual('localConstants/routes/routeNames.enums')
);
jest.mock('redux/selectors/hook', () => ({ hookSelector: jest.fn() }));
jest.mock('redux/slices/hook', () => ({
  resetHook: () => ({ type: 'resetHook' })
}));
jest.mock('react-redux', () => ({
  useSelector: () => ({ hookUrl: 'fixture-sign-request', type: 'sign' }),
  useDispatch: () => mockDispatch
}));
jest.mock('lib/sdkDapp', () => ({
  useGetAccountInfo: () => ({ address: mockAddress }),
  useGetNetworkConfig: () => ({
    network: { apiAddress: 'https://fixture.invalid' }
  }),
  getAccountFromApi: (params: object) => mockGetAccount(params),
  checkIsValidSender: (...args: unknown[]) => mockCheckSender(...args)
}));
jest.mock('../hooks/useValidateAndSignTxs', () => ({
  useValidateAndSignTxs: () => ({
    signedTransactions: mockSignedTransactions,
    txErrors: mockTxErrors
  })
}));
jest.mock('../../useReplyWithCancelled/useReplyWithCancelled', () => ({
  useReplyWithCancelled: () => mockReplyCancelled
}));

const tx = (address = sender) =>
  new Transaction({
    sender: address,
    receiver: other,
    chainID: 'T',
    gasLimit: BigInt(50000)
  });

describe('signed transaction state validation', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockSignedTransactions = null;
    mockTxErrors = {};
    mockGetAccount.mockResolvedValue({ address: mockAddress });
    mockCheckSender.mockReturnValue(true);
  });

  it('cancels when the signing stage reports validation errors', async () => {
    mockTxErrors = { receiver: 'Invalid receiver' };
    renderHook(useSignWithRedirect);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockReplyCancelled).toHaveBeenCalledTimes(1);
    expect(mockGetAccount).not.toHaveBeenCalled();
  });

  it('clears a signed batch when its validation state contains errors', async () => {
    mockSignedTransactions = [tx()];
    mockTxErrors = { amount: 'Invalid amount' };
    renderHook(useSignWithRedirect);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'resetHook' });
    expect(mockReplyCancelled).toHaveBeenCalledTimes(1);
  });

  it('does not accept a batch with distinct sending accounts', async () => {
    mockSignedTransactions = [tx(other), tx(sender)];
    renderHook(useSignWithRedirect);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockGetAccount).toHaveBeenCalledWith({
      address: other.toBech32(),
      baseURL: 'https://fixture.invalid'
    });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'resetHook' });
  });
});
