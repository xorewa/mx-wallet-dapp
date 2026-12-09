import { Address, Transaction } from 'lib/sdkCore';
import { applyGuardianCoSignatures } from '../guardianSigning';

const address = Address.newFromHex('01'.repeat(32));
const guardian = Address.newFromHex('02'.repeat(32));
const replacement = Address.newFromHex('03'.repeat(32));
const authenticate = jest.fn();
const signMessage = jest.fn();
const createProvider = jest.fn();
const applySignature = jest.fn();
const prompt = jest.fn();
const setRequestTransformer = jest.fn();
jest.mock('lib/sdkDapp', () => ({
  refreshNativeAuthTokenLogin: (...args: unknown[]) => authenticate(...args),
  getAccountProvider: () => ({ signMessage })
}));
jest.mock('lib/sdkGuardiansProvider', () => ({
  GuardianProviderFactory: {
    createProvider: (...args: unknown[]) => createProvider(...args),
    setRequestTransformer: (...args: unknown[]) =>
      setRequestTransformer(...args)
  }
}));
jest.mock('providers/GuardianOtp', () => ({
  GuardianOtpPanel: { getInstance: () => ({ showPanel: prompt }) }
}));
jest.mock('redux/store', () => ({ store: { getState: () => ({}) } }));
jest.mock('redux/selectors', () => ({
  networkSelector: () => ({
    activeNetwork: { id: 'local', apiAddress: 'http://localhost:3000' }
  })
}));
const tx = (active = guardian) =>
  new Transaction({
    sender: address,
    receiver: address,
    chainID: 'local',
    gasLimit: 500000n,
    guardian: active
  });
beforeEach(() => {
  jest.resetAllMocks();
  authenticate.mockResolvedValue('synthetic-auth');
  prompt.mockResolvedValue('123456');
  createProvider.mockResolvedValue({ applyGuardianSignature: applySignature });
  applySignature.mockImplementation(
    async ({ transactions }: { transactions: Transaction[] }) =>
      transactions.forEach(
        (item) => (item.guardianSignature = new Uint8Array(64).fill(1))
      )
  );
});
it('refreshes authentication and resolves current guardian for every transaction session', async () => {
  const first = tx(),
    second = tx(replacement);
  await applyGuardianCoSignatures([first], address.toBech32());
  await applyGuardianCoSignatures([second], address.toBech32());
  expect(createProvider).toHaveBeenCalledTimes(2);
  expect(authenticate).toHaveBeenCalledTimes(2);
  expect(first.guardian.toBech32()).toBe(guardian.toBech32());
  expect(second.guardian.toBech32()).toBe(replacement.toBech32());
  expect(first.guardianSignature.length).toBe(64);
  const transform = setRequestTransformer.mock.calls[0][0];
  expect(transform({ headers: { accept: 'json' } })).toEqual({
    headers: { accept: 'json', Authorization: 'Bearer synthetic-auth' }
  });
  const callback = authenticate.mock.calls[0][0].signMessageCallback;
  signMessage.mockResolvedValueOnce({ signed: true });
  await expect(callback({})).resolves.toEqual({ signed: true });
  signMessage.mockResolvedValueOnce(null);
  await expect(callback({})).rejects.toThrow('cancelled');
});
it('rejects missing authentication, cancellation, missing signatures and unexpected guardian identity', async () => {
  await expect(
    applyGuardianCoSignatures([], address.toBech32())
  ).rejects.toThrow('Invalid');
  await expect(
    applyGuardianCoSignatures([tx(Address.Zero())], address.toBech32())
  ).rejects.toThrow('Invalid');
  await expect(
    applyGuardianCoSignatures([tx()], replacement.toBech32())
  ).rejects.toThrow('Invalid');
  authenticate.mockResolvedValueOnce(null);
  await expect(
    applyGuardianCoSignatures([tx()], address.toBech32())
  ).rejects.toThrow('authentication');
  prompt.mockResolvedValueOnce(null);
  await expect(
    applyGuardianCoSignatures([tx()], address.toBech32())
  ).rejects.toThrow('cancelled');
  applySignature.mockResolvedValueOnce(undefined);
  await expect(
    applyGuardianCoSignatures([tx()], address.toBech32())
  ).rejects.toThrow('incomplete');
  applySignature.mockImplementationOnce(async ({ transactions }) => {
    transactions[0].guardian = replacement;
    transactions[0].guardianSignature = new Uint8Array(64);
  });
  await expect(
    applyGuardianCoSignatures([tx()], address.toBech32())
  ).rejects.toThrow('unexpected');
});

it('uses a signer scoped to the existing guarded transaction session when supplied', async () => {
  const dedicatedSigner = jest.fn().mockResolvedValue({ signed: true });
  await applyGuardianCoSignatures([tx()], address.toBech32(), dedicatedSigner);
  const callback = authenticate.mock.calls[0][0].signMessageCallback;
  const challenge = { data: new Uint8Array([1, 2]) };
  await expect(callback(challenge)).resolves.toEqual({ signed: true });
  expect(dedicatedSigner).toHaveBeenCalledWith(challenge);
  expect(signMessage).not.toHaveBeenCalled();
  dedicatedSigner.mockResolvedValueOnce(null);
  await expect(callback(challenge)).rejects.toThrow('cancelled');
});
