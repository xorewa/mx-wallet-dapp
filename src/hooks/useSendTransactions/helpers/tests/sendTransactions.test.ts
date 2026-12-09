import { act, renderHook } from '@testing-library/react';
import {
  AccountTransactionsFactory,
  Address,
  Mnemonic,
  Transaction,
  TransactionsFactoryConfig,
  UserSigner
} from 'lib/sdkCore';
import { useSendTransactions } from '../..';
import { reserveNonce, releaseNonce } from '../nonceSequencer';
import { sendAndTrackTransactions } from '../sendAndTrackTransactions';

const mockAddress = new UserSigner(Mnemonic.generate().deriveKey())
  .getAddress()
  .toBech32();
const mockNavigate = jest.fn();
const mockProvider = { getType: jest.fn(), signTransactions: jest.fn() };
const mockManager = { send: jest.fn(), track: jest.fn() };
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }));
jest.mock('react-redux', () => ({
  useSelector: () => ({
    activeNetwork: { apiAddress: 'https://fixture.invalid' }
  })
}));
jest.mock('redux/selectors', () => ({ networkSelector: jest.fn() }));
jest.mock('lib/sdkDapp', () => ({
  useGetAccountInfo: () => ({ account: { address: mockAddress, nonce: 4 } }),
  getAccountProvider: () => mockProvider,
  ProviderTypeEnum: { walletConnect: 'walletConnect' },
  TransactionManager: { getInstance: () => mockManager }
}));
jest.mock('../nonceSequencer', () => ({
  reserveNonce: jest.fn(),
  releaseNonce: jest.fn()
}));

const tx = () =>
  new Transaction({
    sender: Address.newFromBech32(mockAddress),
    receiver: new UserSigner(Mnemonic.generate().deriveKey()).getAddress(),
    nonce: BigInt(3),
    gasLimit: BigInt(50000),
    gasPrice: BigInt(1000000000),
    chainID: 'T',
    value: BigInt(17)
  });

describe('wallet transaction sending', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockProvider.getType.mockReturnValue('walletConnect');
    mockProvider.signTransactions.mockImplementation(
      async (transactions) => transactions
    );
    mockManager.send.mockImplementation(async (transactions) => transactions);
    mockManager.track.mockResolvedValue('session');
    (reserveNonce as jest.Mock).mockResolvedValue(8);
  });

  it('assigns verified nonces, preserves transaction value and handles confirmed state', async () => {
    const { result } = renderHook(() =>
      useSendTransactions({ redirectRoute: '/dashboard' })
    );
    const first = tx();
    const second = tx();
    await act(async () => {
      expect(await result.current.sendTransactions([first, second])).toBe(
        'session'
      );
    });
    expect(result.current.transactionStatus).toBe('pending');
    const sent = mockProvider.signTransactions.mock.calls[0][0];
    expect(sent.map((item: Transaction) => item.nonce)).toEqual([
      BigInt(8),
      BigInt(9)
    ]);
    expect(sent[0].value).toBe(BigInt(17));
    expect(sent[0].receiver.toBech32()).toBe(first.receiver.toBech32());
    await act(async () => {
      await mockManager.track.mock.calls[0][1].onSuccess('session');
    });
    expect(result.current.transactionStatus).toBe('success');
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    act(() => result.current.resetTransactionStatus());
    expect(result.current.transactionStatus).toBe('idle');
  });

  it('uses the documented delayed guardian registration only for the exact SetGuardian self-transaction', async () => {
    const sender = Address.newFromBech32(mockAddress);
    const factory = new AccountTransactionsFactory({
      config: new TransactionsFactoryConfig({ chainID: 'T' })
    });
    const registration = await factory.createTransactionForSettingGuardian(
      sender,
      {
        guardianAddress: Address.newFromHex('11'.repeat(32)),
        serviceID: 'localGuardian'
      }
    );
    const { result } = renderHook(() => useSendTransactions());
    await act(async () => {
      expect(
        await result.current.sendTransactions([registration], {
          delayedGuardianRegistration: true
        })
      ).toBe('session');
    });
    expect(mockProvider.signTransactions).toHaveBeenCalledWith(
      [expect.any(Transaction)],
      { skipGuardian: true }
    );
    mockProvider.signTransactions.mockClear();
    await act(async () => {
      expect(await result.current.sendTransactions([registration])).toBe(
        'session'
      );
    });
    expect(mockProvider.signTransactions.mock.calls[0]).toHaveLength(1);
    mockProvider.signTransactions.mockClear();
    for (const invalid of [
      [tx()],
      [registration, registration],
      [[registration]],
      []
    ] as Array<Transaction[] | Transaction[][]>) {
      await expect(
        sendAndTrackTransactions({
          transactions: invalid,
          options: { delayedGuardianRegistration: true }
        })
      ).resolves.toBeNull();
    }
    for (const changed of [
      { receiver: Address.newFromHex('33'.repeat(32)) },
      { value: 1n },
      { guarded: true },
      { data: Buffer.from('UnGuardAccount') },
      { data: Buffer.from('SetGuardian@' + '11'.repeat(32) + '@a') }
    ]) {
      const test = Transaction.newFromPlainObject(registration.toPlainObject());
      Object.assign(test, changed);
      if ('guarded' in changed)
        test.guardian = Address.newFromHex('33'.repeat(32));
      await expect(
        sendAndTrackTransactions({
          transactions: [test],
          options: { delayedGuardianRegistration: true }
        })
      ).resolves.toBeNull();
    }
    expect(mockProvider.signTransactions).not.toHaveBeenCalled();
  });

  it('fails closed when nonce reservation fails', async () => {
    (reserveNonce as jest.Mock).mockRejectedValue(new Error('unavailable'));
    const { result } = renderHook(() => useSendTransactions());
    await act(async () => {
      expect(await result.current.sendTransactions([tx()])).toBeNull();
    });
    expect(result.current.transactionStatus).toBe('fail');
    expect(mockProvider.signTransactions).not.toHaveBeenCalled();
  });

  it('rolls back reserved nonces after signing fails, in reverse order', async () => {
    mockProvider.signTransactions.mockRejectedValue(new Error('cancelled'));
    const { result } = renderHook(() => useSendTransactions());
    await act(async () => {
      await result.current.sendTransactions([tx(), tx()]);
    });
    expect(result.current.transactionStatus).toBe('fail');
    expect(
      (releaseNonce as jest.Mock).mock.calls.map(([options]) => options.nonce)
    ).toEqual([9, 8]);
    expect(mockManager.send).not.toHaveBeenCalled();
  });

  it('preserves explicit nonces and does not release them on failure', async () => {
    mockProvider.getType.mockReturnValue('pem');
    mockManager.track.mockResolvedValueOnce(null);
    const { result } = renderHook(() =>
      useSendTransactions({ skipAddNonce: true })
    );
    await act(async () => {
      await result.current.sendTransactions([tx()]);
    });
    expect(mockProvider.signTransactions.mock.calls[0][0][0].nonce).toBe(
      BigInt(3)
    );
    expect(reserveNonce).not.toHaveBeenCalled();
    expect(releaseNonce).not.toHaveBeenCalled();
    expect(result.current.transactionStatus).toBe('fail');
  });

  it('does not release a consumed nonce for an on-chain failure', async () => {
    const { result } = renderHook(() => useSendTransactions());
    await act(async () => {
      await result.current.sendTransactions([tx()]);
    });
    await act(async () => {
      await mockManager.track.mock.calls[0][1].onFail('session');
    });
    expect(result.current.transactionStatus).toBe('fail');
    expect(releaseNonce).not.toHaveBeenCalled();
  });

  it('signs each batch independently and forwards display options', async () => {
    const { result } = renderHook(() => useSendTransactions());
    const batches = [[tx()], [tx(), tx()]];
    await act(async () => {
      await result.current.sendBatchTransactions({ transactions: batches });
    });
    expect(
      mockProvider.signTransactions.mock.calls.map(([batch]) => batch)
    ).toEqual(batches);
    expect(mockManager.send).toHaveBeenCalledWith(batches);
    expect(
      mockManager.track.mock.calls[0][1].transactionsDisplayInfo.successMessage
    ).toBe('Transactions successful');
    const display = { successMessage: 'Fixture complete' };
    await act(async () => {
      await result.current.sendBatchTransactions({
        transactions: batches,
        transactionsDisplayInfo: display
      });
    });
    expect(mockManager.track.mock.calls[1][1].transactionsDisplayInfo).toBe(
      display
    );
  });

  it('returns null when a provider or tracker rejects', async () => {
    mockManager.send.mockRejectedValueOnce(new Error('offline'));
    await expect(
      sendAndTrackTransactions({ transactions: [tx()] })
    ).resolves.toBeNull();
    mockManager.track.mockRejectedValueOnce(new Error('tracker offline'));
    await expect(
      sendAndTrackTransactions({ transactions: [tx()] })
    ).resolves.toBeNull();
  });

  it('completes a confirmed send without navigation when no route is requested', async () => {
    const { result } = renderHook(() => useSendTransactions());
    await act(async () => {
      await result.current.sendTransactions([tx()]);
    });
    await act(async () => {
      await mockManager.track.mock.calls[0][1].onSuccess('session');
    });
    expect(result.current.transactionStatus).toBe('success');
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
