import { act, renderHook, waitFor } from '@testing-library/react';
import { Address, Mnemonic, Transaction, UserSigner } from 'lib/sdkCore';
import { useSignWithRedirect } from '..';
import { mapSignedTransactions } from '../helpers';
import { createNewTransactionsFromRaw } from '../helpers/createNewTransactionsFromRaw';
import { useValidateAndSignTxs } from '../hooks';
import { useSignHookTransactions } from '../hooks/useSignHookTransactions';

const mockSender = new UserSigner(Mnemonic.generate().deriveKey()).getAddress();
const receiver = new UserSigner(Mnemonic.generate().deriveKey()).getAddress();
const mockAddress = mockSender.toBech32();
const mockNavigate = jest.fn();
const mockDispatch = jest.fn();
const mockCancelled = jest.fn();
const mockReply = jest.fn();
const mockValidate = jest.fn();
const mockParse = jest.fn();
const mockGetAccount = jest.fn();
const mockCheckSender = jest.fn();
const mockProvider = { signTransactions: jest.fn() };
const mockManager = { send: jest.fn(), track: jest.fn() };
const mockNetwork = {
  chainId: 'T',
  apiAddress: 'https://fixture.invalid',
  apiTimeout: 2000,
  egldLabel: 'EGLD'
};
let mockHook = {
  hookUrl: 'fixture-sign-request',
  callbackUrl: '',
  type: 'sign'
};
let mockLedger = false;
jest.mock('react-redux', () => ({
  useSelector: () => mockHook,
  useDispatch: () => mockDispatch
}));
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }));
jest.mock('redux/selectors', () => ({ hookSelector: jest.fn() }));
jest.mock('redux/selectors/hook', () => ({ hookSelector: jest.fn() }));
jest.mock('redux/slices/hook', () => ({
  resetHook: () => ({ type: 'resetHook' })
}));
jest.mock('localConstants', () =>
  jest.requireActual('localConstants/routes/routeNames.enums')
);
jest.mock('../../useReplyWithCancelled/useReplyWithCancelled', () => ({
  useReplyWithCancelled: () => mockCancelled
}));
jest.mock('lib/sdkDapp/sdkDapp.hooks', () => ({
  useGetAccountInfo: () => ({
    address: mockAddress,
    account: { address: mockAddress, balance: '1000000000000000000' },
    ledgerAccount: mockLedger ? { version: '1' } : undefined
  }),
  useGetNetworkConfig: () => ({ network: mockNetwork })
}));
jest.mock('lib/sdkDapp/sdkDapp.utils', () => ({
  getAccountProvider: () => mockProvider,
  TransactionManager: { getInstance: () => mockManager }
}));
jest.mock('lib/sdkDapp', () => ({
  ...jest.requireMock('lib/sdkDapp/sdkDapp.hooks'),
  GAS_LIMIT: 50000,
  GAS_PRICE: 1000000000,
  getAccountFromApi: (options: object) => mockGetAccount(options),
  checkIsValidSender: (...args: unknown[]) => mockCheckSender(...args)
}));
jest.mock('lib/sdkDappForm/sdkDappForm.utils', () => ({
  validateSignTransactions: (options: object) => mockValidate(options)
}));
jest.mock('lib/sdkJsWebWalletIo/sdkJsWebWalletIo.utils', () => ({
  parseSignUrl: (url: string) => mockParse(url)
}));
jest.mock('lib/sdkJsWebWalletIo', () => ({
  replyToDapp: (options: object) => mockReply(options)
}));
jest.mock('lib/sdkDappWebWalletCrossWindowProvider', () => ({
  WindowProviderResponseEnums: {
    signTransactionsResponse: 'signTransactionsResponse'
  }
}));

const raw = () => ({
  sender: mockAddress,
  receiver: receiver.toBech32(),
  chainID: 'T',
  gasLimit: 50000,
  gasPrice: 1000000000,
  nonce: 7,
  value: '42',
  version: 1,
  data: 'memo'
});

describe('SDK transaction signing and callback handling', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockHook = {
      hookUrl: 'fixture-sign-request',
      callbackUrl: '',
      type: 'sign'
    };
    mockLedger = false;
    mockParse.mockReturnValue({ txs: [raw()], executeAfterSign: 'false' });
    mockValidate.mockResolvedValue({ errors: {} });
    mockProvider.signTransactions.mockImplementation(
      async (transactions) => transactions
    );
    mockManager.send.mockImplementation(async (transactions) => transactions);
    mockManager.track.mockResolvedValue('fixture-session');
    mockGetAccount.mockResolvedValue({ address: mockAddress });
    mockCheckSender.mockReturnValue(true);
  });

  it('constructs a real SDK transaction, preserving sender, value, chain and memo', () => {
    const [tx] = createNewTransactionsFromRaw({
      address: mockAddress,
      chainId: 'T',
      transactions: [{ ...raw(), sender: '' }]
    });
    expect(tx.sender.toBech32()).toBe(mockAddress);
    expect(tx.receiver.toBech32()).toBe(receiver.toBech32());
    expect(tx.nonce).toBe(BigInt(7));
    expect(tx.value).toBe(BigInt(42));
    expect(Buffer.from(tx.data).toString()).toBe('memo');
    expect(
      mapSignedTransactions({
        address: mockAddress,
        signedTransactions: [tx],
        isLedgerWithHashSign: true
      })[0]
    ).toMatchObject({
      version: 2,
      options: 1,
      sender: mockAddress,
      receiver: receiver.toBech32(),
      value: '42'
    });
  });

  it('rejects validation errors without prompting the signer', async () => {
    const { result } = renderHook(useSignHookTransactions);
    mockValidate
      .mockResolvedValueOnce({ errors: { amount: 'invalid amount' } })
      .mockResolvedValueOnce(undefined);
    await expect(result.current(mockHook.hookUrl)).resolves.toMatchObject({
      signedTransactions: [],
      txErrors: { amount: 'invalid amount' }
    });
    await expect(result.current(mockHook.hookUrl)).resolves.toMatchObject({
      signedTransactions: [],
      txErrors: {}
    });
    expect(mockProvider.signTransactions).not.toHaveBeenCalled();
  });

  it('tracks explicitly requested execution and handles a missing or failed session', async () => {
    mockParse.mockReturnValue({ txs: [raw()], executeAfterSign: 'true' });
    const { result } = renderHook(useSignHookTransactions);
    const response = await result.current(mockHook.hookUrl);
    expect(response.sessionId).toBe('fixture-session');
    expect(response.signedTransactions?.[0]).toBeInstanceOf(Transaction);
    expect(mockManager.send).toHaveBeenCalledTimes(1);
    mockManager.track.mockResolvedValueOnce(null);
    await expect(result.current(mockHook.hookUrl)).resolves.toMatchObject({
      signedTransactions: [],
      sessionId: null
    });
    mockProvider.signTransactions.mockRejectedValueOnce(new Error('cancelled'));
    await expect(result.current(mockHook.hookUrl)).resolves.toMatchObject({
      signedTransactions: [],
      sessionId: null
    });
  });

  it('returns signed transactions via the external callback without broadcasting', async () => {
    mockHook.callbackUrl = 'https://fixture.invalid/complete';
    mockLedger = true;
    const { result } = renderHook(useValidateAndSignTxs);
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.signedTransactions).toHaveLength(1);
    expect(mockReply).toHaveBeenCalledWith(
      expect.objectContaining({
        callbackUrl: mockHook.callbackUrl,
        postMessageData: expect.objectContaining({
          payload: {
            data: [
              expect.objectContaining({
                sender: mockAddress,
                receiver: receiver.toBech32(),
                value: '42',
                version: 2,
                options: 1
              })
            ]
          }
        })
      })
    );
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'resetHook' });
    expect(mockManager.send).not.toHaveBeenCalled();
  });

  it('navigates a same-origin callback and falls back to dashboard for absent or malformed callbacks', async () => {
    for (const [callbackUrl, route] of [
      [window.origin + '/complete?status=ok', '/complete?status=ok'],
      ['', '/dashboard'],
      ['invalid-url', '/dashboard']
    ]) {
      mockHook.callbackUrl = callbackUrl;
      const hook = renderHook(useValidateAndSignTxs);
      await waitFor(() => expect(mockNavigate).toHaveBeenLastCalledWith(route));
      hook.unmount();
    }
    expect(mockReply).not.toHaveBeenCalled();
  });

  it('reports a cancelled signature and skips unrelated hook types', async () => {
    mockProvider.signTransactions.mockResolvedValueOnce([]);
    const hook = renderHook(useValidateAndSignTxs);
    await waitFor(() => expect(mockCancelled).toHaveBeenCalledTimes(1));
    hook.unmount();
    mockHook.type = 'login';
    renderHook(useValidateAndSignTxs);
    expect(mockProvider.signTransactions).toHaveBeenCalledTimes(1);
  });

  it('revalidates a valid signed transaction against the configured account API', async () => {
    const { rerender } = renderHook(useSignWithRedirect);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockCheckSender).toHaveBeenCalledWith({ address: mockAddress }, [
      mockAddress
    ]);
    expect(mockGetAccount).toHaveBeenCalledWith({
      address: undefined,
      baseURL: mockNetwork.apiAddress
    });
    await act(async () => {
      mockHook = { ...mockHook, type: 'login' };
      rerender();
    });
    expect(mockGetAccount).toHaveBeenCalledTimes(1);
  });

  it('preserves optional empty data and the window-provider response format', () => {
    const { data: ignored, ...withoutData } = raw();
    expect(ignored).toBe('memo');
    const [tx] = createNewTransactionsFromRaw({
      address: mockAddress,
      chainId: 'T',
      transactions: [withoutData]
    });
    expect(tx.data).toHaveLength(0);
    const previous = window.opener;
    try {
      window.opener = {};
      const plain = mapSignedTransactions({
        address: mockAddress,
        signedTransactions: [tx],
        isLedgerWithHashSign: false
      })[0];
      expect(plain.data).toBe(tx.toPlainObject().data);
      expect(plain.version).toBe(1);
    } finally {
      window.opener = previous;
    }
  });

  it('uses an explicitly supplied callback', () => {
    const { useReplyWithSignedTransactions } = jest.requireActual(
      '../hooks/useReplyWithSignedTransactions'
    );
    const { result } = renderHook(() =>
      useReplyWithSignedTransactions({
        callbackUrl: 'https://fixture.invalid/done'
      })
    );
    result.current([]);
    expect(mockReply).toHaveBeenCalledWith(
      expect.objectContaining({ callbackUrl: 'https://fixture.invalid/done' })
    );
  });

  it('resets a signing hook when the account validator rejects the sender', async () => {
    mockCheckSender.mockReturnValue(false);
    renderHook(useSignWithRedirect);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockCheckSender).toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledTimes(2);
  });

  it('serializes a draft with SDK default gas and address values without broadcasting', () => {
    const draft = new Transaction({
      sender: Address.empty(),
      receiver: Address.empty(),
      chainID: 'T',
      gasLimit: BigInt(0),
      gasPrice: BigInt(0)
    });
    const [mapped] = mapSignedTransactions({
      address: mockAddress,
      signedTransactions: [draft],
      isLedgerWithHashSign: false
    });
    expect(mapped).toMatchObject({
      sender: mockAddress,
      receiver: mockAddress,
      gasLimit: 50000,
      gasPrice: 1000000000,
      value: '0',
      data: ''
    });
    expect(mockManager.send).not.toHaveBeenCalled();
  });
});
