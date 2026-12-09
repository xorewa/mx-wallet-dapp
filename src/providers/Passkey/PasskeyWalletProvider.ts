import { PasskeyProvider } from '@xorewa/sdk-passkey-provider';
import { resetNonceSequencer } from 'hooks/useSendTransactions/helpers/nonceSequencer';
import {
  Address,
  Message,
  MessageComputer,
  Transaction,
  TransactionComputer,
  UserVerifier
} from 'lib/sdkCore';
import { IProvider, signTransactions } from 'lib/sdkDapp';
import { IDAppProviderAccount } from 'lib/sdkDappUtils';
import { applyGuardianCoSignatures } from 'providers/FileProvider';
import { getCurrentNetwork } from 'utils/api/getCurrentNetwork';

export const LOCAL_PASSKEY = 'localPasskey';
export const isPasskeyAvailable = (
  network: ReturnType<typeof getCurrentNetwork>
) => network.id !== 'mainnet' && Boolean(network.toolsApi);

let creationName: string | undefined;
export const preparePasskeyCreation = (name?: string) => {
  creationName = name;
};

export class PasskeyWalletProvider implements IProvider {
  private account: IDAppProviderAccount = { address: '' };
  private readonly provider = PasskeyProvider.getInstance();
  private readonly network = getCurrentNetwork();
  private walletName = creationName;
  private generation = 0;
  private signing = false;

  constructor() {
    creationName = undefined;
  }
  getType() {
    return LOCAL_PASSKEY;
  }
  getAccount() {
    return this.account;
  }
  setAccount(value: IDAppProviderAccount) {
    this.account = value;
    this.provider.setAddress(value.address);
  }
  async getAddress() {
    return this.account.address;
  }
  isInitialized() {
    return this.provider.isInitialized();
  }
  isConnected() {
    return Boolean(this.account.address);
  }

  async init() {
    if (!isPasskeyAvailable(this.network))
      throw new Error('Passkey service unavailable on this network.');
    this.provider.setPasskeyServiceUrl(this.network.toolsApi ?? '');
    return this.provider.init();
  }
  private assertNetwork() {
    const current = getCurrentNetwork();
    if (
      current.id !== this.network.id ||
      current.toolsApi !== this.network.toolsApi
    ) {
      throw new Error('Network changed. Unlock again before signing.');
    }
  }
  private assertSession(generation: number) {
    this.assertNetwork();
    if (generation !== this.generation)
      throw new Error('Passkey session changed. Unlock again.');
  }
  async login(options?: { token?: string }) {
    this.assertNetwork();
    const generation = ++this.generation;
    const walletName = this.walletName;
    this.walletName = undefined;
    await this.init();
    this.provider.cancelAction();
    await this.provider.logout();
    const result = walletName
      ? await this.provider.createAccount({
          walletName,
          token: options?.token
        })
      : await this.provider.login({ token: options?.token });
    this.assertSession(generation);
    if (!result.address || (options?.token && !result.signature))
      throw new Error('Passkey authentication failed.');
    const account = {
      address: result.address,
      signature: result.signature ?? ''
    };
    this.setAccount(account);
    return account;
  }
  async logout() {
    this.generation++;
    this.provider.cancelAction();
    this.account = { address: '' };
    resetNonceSequencer();
    return this.provider.isInitialized() ? this.provider.logout() : true;
  }
  cancelLogin() {
    this.generation++;
    this.provider.cancelAction();
  }

  private async signReviewedTransactions(transactions: Transaction[]) {
    this.assertNetwork();
    if (
      !this.account.address ||
      transactions.some((tx) => tx.sender.toBech32() !== this.account.address)
    ) {
      throw new Error('Passkey account does not match transaction sender.');
    }
    const generation = this.generation;
    const copies = transactions.map((tx) =>
      Transaction.newFromPlainObject(tx.toPlainObject())
    );
    const signed = await this.provider.signTransactions(copies);
    const signatures = signed.map((tx) => tx.signature);
    this.assertSession(generation);
    if (signatures.length !== transactions.length)
      throw new Error('Incomplete passkey signatures.');
    const computer = new TransactionComputer();
    const verifier = UserVerifier.fromAddress(
      Address.newFromBech32(this.account.address)
    );
    const valid = await Promise.all(
      transactions.map((tx, i) =>
        verifier.verify(computer.computeBytesForSigning(tx), signatures[i])
      )
    );
    this.assertSession(generation);
    if (valid.some((result) => !result))
      throw new Error('Passkey transaction signature verification failed.');
    transactions.forEach((tx, i) => {
      tx.signature = signatures[i];
    });
    return transactions;
  }
  async signTransaction(transaction: Transaction) {
    return (await this.signTransactions([transaction]))[0];
  }
  async signTransactions(transactions: Transaction[]) {
    if (this.signing)
      throw new Error('A passkey operation is already in progress.');
    const generation = this.generation;
    this.signing = true;
    try {
      const signed = await signTransactions({
        transactions,
        handleSign: this.signReviewedTransactions.bind(this),
        options: { skipGuardian: true }
      });
      this.assertSession(generation);
      const guarded = signed.filter((tx) => !tx.guardian.isEmpty());
      if (guarded.length)
        await applyGuardianCoSignatures(
          guarded,
          this.account.address,
          (message) => this.signValidatedMessage(message, generation)
        );
      this.assertSession(generation);
      return signed;
    } finally {
      this.signing = false;
    }
  }
  async signMessage(message: Message) {
    if (this.signing)
      throw new Error('A passkey operation is already in progress.');
    this.signing = true;
    try {
      return await this.signValidatedMessage(message, this.generation);
    } finally {
      this.signing = false;
    }
  }

  // The only nested message operation is the NativeAuth challenge requested
  // by our transaction's Guardian co-signing flow. Public signing retains
  // the concurrency lock, and the nested signature has the same account,
  // network, generation and exact-byte checks.
  private async signValidatedMessage(message: Message, generation: number) {
    this.assertSession(generation);
    if (
      !this.account.address ||
      (message.address && message.address.toBech32() !== this.account.address)
    ) {
      throw new Error('Passkey account does not match message signer.');
    }
    const signed = await this.provider.signMessage(
      new Message({
        data: Uint8Array.from(message.data),
        address: Address.newFromBech32(this.account.address),
        version: message.version,
        signer: message.signer
      })
    );
    if (!signed.signature) throw new Error('No passkey signature returned.');
    const signature = signed.signature;
    this.assertSession(generation);
    const verified = await UserVerifier.fromAddress(
      Address.newFromBech32(this.account.address)
    ).verify(new MessageComputer().computeBytesForSigning(message), signature);
    this.assertSession(generation);
    if (!verified)
      throw new Error('Passkey message signature verification failed.');
    message.signature = signature;
    return message;
  }
}
