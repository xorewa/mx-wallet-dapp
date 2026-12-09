import { Address, Message, Transaction } from 'lib/sdkCore';
import { getAccountProvider, refreshNativeAuthTokenLogin } from 'lib/sdkDapp';
import {
  GenericGuardianProvider,
  GuardianProviderFactory
} from 'lib/sdkGuardiansProvider';
import { GuardianOtpPanel } from 'providers/GuardianOtp';
import { networkSelector } from 'redux/selectors';
import { store } from 'redux/store';

export async function applyGuardianCoSignatures(
  transactions: Transaction[],
  address: string,
  signAuthMessage?: (message: Message) => Promise<Message>
): Promise<void> {
  const { activeNetwork } = networkSelector(store.getState());
  if (
    !transactions.length ||
    transactions.some(
      (transaction) =>
        transaction.sender.toBech32() !== address ||
        transaction.guardian.isEmpty() ||
        transaction.guardian.equals(Address.Zero())
    )
  )
    throw new Error('Invalid transactions for guardian co-signing.');
  const token = await refreshNativeAuthTokenLogin({
    signMessageCallback: async (message) => {
      const signed = await (signAuthMessage
        ? signAuthMessage(message)
        : getAccountProvider().signMessage(message));
      if (!signed) throw new Error('Guardian authentication cancelled.');
      return signed;
    },
    nativeAuthClientConfig: {
      apiAddress: activeNetwork.apiAddress,
      origin: window.location.origin
    }
  });
  if (!token) throw new Error('Guardian authentication required.');
  GuardianProviderFactory.setRequestTransformer((config) => ({
    ...config,
    headers: { ...config.headers, Authorization: `Bearer ${token}` }
  }));
  // Resolve from fresh account guardian info on each co-sign. A provider
  // cached by account becomes stale when a pending guardian is activated.
  const provider: GenericGuardianProvider =
    await GuardianProviderFactory.createProvider({
      address,
      apiAddress: activeNetwork.apiAddress,
      networkId: activeNetwork.id
    });
  const code = await GuardianOtpPanel.getInstance().showPanel();
  if (!code) throw new Error('Guardian confirmation cancelled.');
  const expected = transactions.map((transaction) =>
    transaction.guardian.toBech32()
  );
  await provider.applyGuardianSignature({ transactions, code });
  if (
    transactions.some(
      (transaction, index) =>
        transaction.guardian.toBech32() !== expected[index] ||
        transaction.guardianSignature.length !== 64
    )
  )
    throw new Error(
      'Guardian returned an incomplete or unexpected co-signature.'
    );
}
