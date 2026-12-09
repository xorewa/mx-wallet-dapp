import { resetNonceSequencer } from 'hooks/useSendTransactions/helpers/nonceSequencer';
import {
  Address,
  Message,
  MessageComputer,
  Transaction,
  TransactionComputer,
  UserSecretKey,
  UserSigner,
  UserVerifier
} from 'lib/sdkCore';
import { applyGuardianCoSignatures } from 'providers/FileProvider';
import {
  isPasskeyAvailable,
  LOCAL_PASSKEY,
  PasskeyWalletProvider,
  preparePasskeyCreation
} from './PasskeyWalletProvider';

const walletSigner = new UserSigner(UserSecretKey.generate());
const address = walletSigner.getAddress();
const account = address.toBech32();
const receiver = Address.newFromHex('02'.repeat(32));
let network = { id: 'devnet', toolsApi: 'https://tools.example.test' };
const sdk = {
  init: jest.fn().mockResolvedValue(true),
  isInitialized: jest.fn().mockReturnValue(true),
  setPasskeyServiceUrl: jest.fn(),
  setAddress: jest.fn(),
  login: jest.fn(),
  createAccount: jest.fn(),
  logout: jest.fn().mockResolvedValue(true),
  cancelAction: jest.fn(),
  signTransactions: jest.fn(),
  signMessage: jest.fn()
};

jest.mock('@xorewa/sdk-passkey-provider', () => ({
  PasskeyProvider: { getInstance: () => sdk }
}));
jest.mock('utils/api/getCurrentNetwork', () => ({
  getCurrentNetwork: () => network
}));
jest.mock('lib/sdkDapp', () => ({
  signTransactions: ({ transactions, handleSign }: any) =>
    handleSign(transactions)
}));
jest.mock('providers/FileProvider', () => ({
  applyGuardianCoSignatures: jest.fn()
}));
jest.mock('hooks/useSendTransactions/helpers/nonceSequencer', () => ({
  resetNonceSequencer: jest.fn()
}));

const makeTransaction = (sender = address) =>
  new Transaction({
    sender,
    receiver,
    nonce: 7n,
    value: 100n,
    gasLimit: 50000n,
    chainID: 'D'
  });
const makeMessage = (sender = address) =>
  new Message({
    address: sender,
    data: new Uint8Array([0, 255, 100])
  });

beforeEach(() => {
  jest.clearAllMocks();
  network = { id: 'devnet', toolsApi: 'https://tools.example.test' };
  sdk.isInitialized.mockReturnValue(true);
  sdk.login.mockResolvedValue({
    address: account,
    signature: 'fixture-signature'
  });
  sdk.createAccount.mockResolvedValue({
    address: account,
    signature: 'fixture-signature'
  });
  sdk.signTransactions.mockImplementation(
    async (transactions: Transaction[]) => {
      for (const tx of transactions)
        tx.signature = await walletSigner.sign(
          new TransactionComputer().computeBytesForSigning(tx)
        );
      return transactions;
    }
  );
  sdk.signMessage.mockImplementation(async (message: Message) => {
    message.signature = await walletSigner.sign(
      new MessageComputer().computeBytesForSigning(message)
    );
    return message;
  });
});

describe('Local passkey wallet provider (SDK core 16)', () => {
  it('preserves the upstream Mainnet gate and requires a configured Tools service', async () => {
    expect(isPasskeyAvailable(network as any)).toBe(true);
    network = { ...network, id: 'mainnet' };
    expect(isPasskeyAvailable(network as any)).toBe(false);
    await expect(new PasskeyWalletProvider().init()).rejects.toThrow(
      'unavailable'
    );
    network = { id: 'devnet', toolsApi: '' };
    await expect(new PasskeyWalletProvider().init()).rejects.toThrow(
      'unavailable'
    );
  });

  it('authenticates, creates a distinct new wallet once, and logs out securely', async () => {
    const provider = new PasskeyWalletProvider();
    expect(provider.getType()).toBe(LOCAL_PASSKEY);
    expect(provider.isInitialized()).toBe(true);
    expect(provider.isConnected()).toBe(false);
    expect(await provider.login({ token: 'fixture-token' })).toEqual({
      address: account,
      signature: 'fixture-signature'
    });
    expect(sdk.setPasskeyServiceUrl).toHaveBeenCalledWith(network.toolsApi);
    expect(sdk.login).toHaveBeenCalledWith({ token: 'fixture-token' });
    expect(await provider.getAddress()).toBe(account);
    expect(provider.getAccount()?.address).toBe(account);
    expect(provider.isConnected()).toBe(true);
    expect(await provider.logout()).toBe(true);
    expect(resetNonceSequencer).toHaveBeenCalled();
    expect(provider.isConnected()).toBe(false);
    preparePasskeyCreation('Fixture');
    const creating = new PasskeyWalletProvider();
    await creating.login({ token: 'fixture-token' });
    expect(sdk.createAccount).toHaveBeenCalledWith({
      walletName: 'Fixture',
      token: 'fixture-token'
    });
    await creating.login();
    await new PasskeyWalletProvider().login();
    expect(sdk.createAccount).toHaveBeenCalledTimes(1);
    preparePasskeyCreation('Cancelled fixture');
    preparePasskeyCreation();
    await new PasskeyWalletProvider().login();
    expect(sdk.createAccount).toHaveBeenCalledTimes(1);
    sdk.isInitialized.mockReturnValue(false);
    expect(await new PasskeyWalletProvider().logout()).toBe(true);
  });

  it('rejects missing addresses or Native Auth signatures', async () => {
    sdk.login.mockResolvedValueOnce({ address: '' });
    await expect(new PasskeyWalletProvider().login()).rejects.toThrow(
      'authentication failed'
    );
    sdk.login.mockResolvedValueOnce({ address: account });
    await expect(
      new PasskeyWalletProvider().login({ token: 'fixture' })
    ).rejects.toThrow('authentication failed');
    sdk.login.mockResolvedValueOnce({ address: account });
    expect(await new PasskeyWalletProvider().login()).toEqual({
      address: account,
      signature: ''
    });
  });

  it('verifies exact signature bytes and invokes the existing co-signer for guarded transactions', async () => {
    const provider = new PasskeyWalletProvider();
    await provider.login();
    const tx = makeTransaction();
    const guarded = makeTransaction();
    guarded.guardian = Address.newFromHex('03'.repeat(32));
    guarded.version = 2;
    guarded.options = 2;
    expect(await provider.signTransactions([tx, guarded])).toEqual([
      tx,
      guarded
    ]);
    for (const signed of [tx, guarded])
      expect(
        await UserVerifier.fromAddress(address).verify(
          new TransactionComputer().computeBytesForSigning(signed),
          signed.signature
        )
      ).toBe(true);
    expect(applyGuardianCoSignatures).toHaveBeenCalledWith(
      [guarded],
      account,
      expect.any(Function)
    );
    const single = makeTransaction();
    expect(await provider.signTransaction(single)).toBe(single);
    expect(sdk.signTransactions.mock.calls[0][0][0]).not.toBe(tx);
  });

  it('signs the Guardian NativeAuth challenge inside the transaction session, while ordinary concurrent signing remains blocked', async () => {
    const provider = new PasskeyWalletProvider();
    await provider.login();
    const transaction = makeTransaction();
    transaction.guardian = receiver;
    const challenge = makeMessage();
    const coSign = jest.mocked(applyGuardianCoSignatures);
    coSign.mockImplementationOnce(
      async (transactions, signer, signAuthMessage) => {
        expect(transactions).toEqual([transaction]);
        expect(signer).toBe(account);
        await expect(provider.signMessage(makeMessage())).rejects.toThrow(
          'already in progress'
        );
        const signed = await signAuthMessage!(challenge);
        expect(signed).toBe(challenge);
        expect(
          await UserVerifier.fromAddress(address).verify(
            new MessageComputer().computeBytesForSigning(challenge),
            signed.signature!
          )
        ).toBe(true);
      }
    );
    await expect(provider.signTransaction(transaction)).resolves.toBe(
      transaction
    );
    expect(sdk.signMessage).toHaveBeenCalledTimes(1);
  });

  it('rejects foreign senders, incomplete signatures and changed transaction bytes', async () => {
    const provider = new PasskeyWalletProvider();
    await expect(provider.signTransaction(makeTransaction())).rejects.toThrow(
      'does not match'
    );
    await provider.login();
    await expect(
      provider.signTransaction(makeTransaction(receiver))
    ).rejects.toThrow('does not match');
    sdk.signTransactions.mockResolvedValueOnce([]);
    await expect(provider.signTransaction(makeTransaction())).rejects.toThrow(
      'Incomplete'
    );
    sdk.signTransactions.mockImplementationOnce(async ([tx]: Transaction[]) => {
      tx.value += 1n;
      tx.signature = await walletSigner.sign(
        new TransactionComputer().computeBytesForSigning(tx)
      );
      return [tx];
    });
    const original = makeTransaction();
    await expect(provider.signTransaction(original)).rejects.toThrow(
      'verification failed'
    );
    expect(original.signature.length).toBe(0);
  });

  it('preserves binary message bytes and fails closed on wrong or absent signatures', async () => {
    const provider = new PasskeyWalletProvider();
    await provider.login();
    const message = makeMessage();
    expect(await provider.signMessage(message)).toBe(message);
    expect(
      await UserVerifier.fromAddress(address).verify(
        new MessageComputer().computeBytesForSigning(message),
        message.signature!
      )
    ).toBe(true);
    await expect(provider.signMessage(makeMessage(receiver))).rejects.toThrow(
      'does not match'
    );
    sdk.signMessage.mockResolvedValueOnce(makeMessage());
    await expect(provider.signMessage(makeMessage())).rejects.toThrow(
      'No passkey signature'
    );
    sdk.signMessage.mockImplementationOnce(async (altered: Message) => {
      altered.data = new Uint8Array([1]);
      altered.signature = await walletSigner.sign(
        new MessageComputer().computeBytesForSigning(altered)
      );
      return altered;
    });
    await expect(provider.signMessage(makeMessage())).rejects.toThrow(
      'verification failed'
    );
  });

  it('rejects changed networks and stale or concurrent signing sessions', async () => {
    const provider = new PasskeyWalletProvider();
    await provider.login();
    let resolveSign!: (value: Message) => void;
    sdk.signMessage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSign = resolve;
        })
    );
    const signing = provider.signMessage(makeMessage());
    await expect(provider.signTransaction(makeTransaction())).rejects.toThrow(
      'already in progress'
    );
    await expect(provider.signMessage(makeMessage())).rejects.toThrow(
      'already in progress'
    );
    provider.cancelLogin();
    const result = makeMessage();
    result.signature = await walletSigner.sign(
      new MessageComputer().computeBytesForSigning(result)
    );
    resolveSign(result);
    await expect(signing).rejects.toThrow('session changed');
    network = { ...network, toolsApi: 'https://other.example.test' };
    await expect(provider.signMessage(makeMessage())).rejects.toThrow(
      'Network changed'
    );
  });
});
