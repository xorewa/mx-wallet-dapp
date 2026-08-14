import { resetNonceSequencer } from 'hooks/useSendTransactions/helpers/nonceSequencer';
import {
  Address,
  Message,
  MessageComputer,
  Transaction,
  TransactionComputer,
  UserSecretKey,
  UserSigner
} from 'lib/sdkCore';
import { IProvider, ProviderType, signTransactions } from 'lib/sdkDapp';
import { IDAppProviderAccount } from 'lib/sdkDappUtils';
import {
  GenericGuardianProvider,
  GuardianProviderFactory
} from 'lib/sdkGuardiansProvider';
import { GuardianOtpPanel } from 'providers/GuardianOtp';
import { networkSelector } from 'redux/selectors';
import { store } from 'redux/store';
import { IFileProviderOptions } from 'types/providers';

const notInitializedError = (caller: string) => () => {
  throw new Error(`Unable to perform ${caller}, Provider not initialized`);
};

let privateKey = '';

// Keyed by `${networkId}:${address}` -- creating a guardian provider costs two
// HTTP round trips (account guardian info + the service's /guardian/config),
// so it's cached for the lifetime of the page rather than redone on every
// single transaction send. Only the guardian service's URL is read from it
// here (never its cached isGuarded/guardianAddress fields, which could go
// stale across guardian-state-changing transactions) -- FileProvider decides
// whether co-signing is needed from each transaction's own `.guardian` field,
// which sdk-dapp always (re)populates from fresh account state before signing.
const guardianProviderCache = new Map<string, GenericGuardianProvider>();

export const setProviderPrivateKey = (key: string | null) => {
  privateKey = key || '';
};

export abstract class FileProvider implements IProvider {
  protected _anchor?: HTMLElement;
  protected _account: IDAppProviderAccount = {
    address: ''
  };

  constructor(options?: IFileProviderOptions) {
    this._anchor = options?.anchor;
    if (options?.address) {
      this.setAccount({
        address: options.address
      });
    }
  }

  isInitialized() {
    return Boolean(this._account.address);
  }

  isConnected(): boolean {
    return Boolean(privateKey);
  }

  getTokenLoginSignature(): string | undefined {
    return this._account.signature;
  }

  setAccount(value: IDAppProviderAccount) {
    this._account = value;
  }

  getAccount(): IDAppProviderAccount | null {
    return this._account;
  }

  async getAddress(): Promise<string | undefined> {
    return this._account.address;
  }

  async init() {
    return true;
  }

  abstract getType(): ProviderType;

  async signTransaction(transaction: Transaction) {
    const _privateKey = await this._getPrivateKey('signTransaction');
    const signer = new UserSigner(UserSecretKey.fromString(_privateKey));
    const transactionComputer = new TransactionComputer();
    const bytesToSign = transactionComputer.computeBytesForSigning(transaction);
    const signature = await signer.sign(bytesToSign);
    transaction.signature = new Uint8Array(signature);

    return transaction;
  }

  private async _signTransactions(transactions: Transaction[]) {
    const signedTransactions: Transaction[] = [];
    for (const transaction of transactions) {
      const signedTransaction = await this.signTransaction(transaction);
      signedTransactions.push(signedTransaction);
    }
    return signedTransactions;
  }

  async signTransactions(transactions: Transaction[]) {
    const hasPrivateKey = await this._getPrivateKey('signTransactions');
    if (!hasPrivateKey) {
      throw Error('Unable to sign transactions.');
    }

    // UnGuardAccount is NOT protocol-exempt from guardian co-signing --
    // verified directly against mx-chain-go's actual validation logic
    // (process/transaction/baseProcess.go, VerifyGuardian ->
    // checkGuardedAccountUnguardedTxPermission ->
    // checkOperationAllowedToBypassGuardian), which only allows an unguarded
    // transaction on an already-guarded account when
    // process.IsSetGuardianCall(tx.GetData()) is true -- and that check
    // matches only the literal "SetGuardian" builtin function call, nothing
    // else. UnGuardAccount does NOT get that exemption: it needs the active
    // guardian's co-signature like any other transaction from a guarded
    // account. An earlier version of this file assumed otherwise (based on
    // a wallet-side comment that turned out to be wrong, not the protocol
    // itself) and explicitly cleared .guardian/.options before signing --
    // that produced a transaction the chain accepts as well-formed but
    // never executes ("not allowed to bypass guardian"), which surfaces as
    // a transaction stuck "pending" forever with no explicit error.
    // Removing a guardian therefore genuinely depends on the guardian
    // service being reachable, same as every other guarded operation --
    // there is no owner-only recovery path for this specific case.

    // skipGuardian here only opts out of sdk-dapp's own guarded-signing path
    // (which redirects through a CrossWindowProvider popup at the web
    // wallet's URL -- meant for wallets that don't hold the guardian
    // co-signing logic themselves). `tx.guardian`/`.options`/`.version` are
    // already set upstream, before this method is ever called, whenever the
    // account is guarded (see signTransactionsWithProvider in sdk-dapp) --
    // this file provider fetches the actual guardianSignature itself, below,
    // from our own self-hosted guardian co-signer.
    const signedTransactions = await signTransactions({
      transactions,
      handleSign: this._signTransactions.bind(this),
      options: { skipGuardian: true }
    });

    const guardedTransactions = signedTransactions.filter(
      (transaction) => !transaction.guardian.isEmpty()
    );

    if (guardedTransactions.length > 0) {
      await this._applyGuardianCoSignatures(guardedTransactions);
    }

    return signedTransactions;
  }

  private async _applyGuardianCoSignatures(
    transactions: Transaction[]
  ): Promise<void> {
    const provider = await this._getGuardianProvider();
    if (!provider) {
      throw new Error(
        'This account is guarded, but the guardian co-signing service is unavailable on this network.'
      );
    }

    const code = await GuardianOtpPanel.getInstance().showPanel();
    if (!code) {
      throw new Error('Guardian confirmation cancelled.');
    }

    await provider.applyGuardianSignature({ transactions, code });
  }

  private async _getGuardianProvider(): Promise<GenericGuardianProvider | null> {
    const { activeNetwork } = networkSelector(store.getState());
    const cacheKey = `${activeNetwork.id}:${this._account.address}`;

    const cached = guardianProviderCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const provider = await GuardianProviderFactory.createProvider({
        address: this._account.address,
        apiAddress: activeNetwork.apiAddress,
        networkId: activeNetwork.id
      });
      guardianProviderCache.set(cacheKey, provider);
      return provider;
    } catch (error) {
      console.error('Failed to create guardian provider', error);
      return null;
    }
  }

  async login(options?: { token?: string }): Promise<{
    address: string;
    signature: string;
  }> {
    return new Promise(async (resolve, reject) => {
      const loginResult = await this.showLoginPanel();

      if (!loginResult.address || !loginResult.privateKey) {
        return reject('User cancelled login');
      }

      privateKey = loginResult.privateKey;

      this.handleLoginResult(loginResult);

      this.setAccount({
        address: loginResult.address
      });

      // setProviderType(this.getType());

      const token = options?.token;

      if (!token) {
        resolve({
          address: loginResult.address,
          signature: ''
        });
        return;
      }

      const message = `${loginResult.address}${token}{}`;
      const msg = new Message({
        address: new Address(loginResult.address),
        data: this.encodeMessage(message)
      });
      const signedMessage = await this.signMessage(msg);

      if (!signedMessage.signature) {
        resolve({
          address: loginResult.address,
          signature: ''
        });
        return;
      }

      const signature = this.formatSignature(signedMessage.signature);

      this.setAccount({
        address: loginResult.address,
        signature
      });

      resolve({
        address: loginResult.address,
        signature
      });
    });
  }

  async logout() {
    privateKey = '';
    this._account = {
      address: ''
    };
    // The nonce sequencer's cursor is keyed by address+apiAddress, so
    // logging into a different address or switching networks already
    // invalidates it on its own -- the one case that doesn't change that
    // key is logging out and back into the *same* address on the same
    // network, which needs this explicit reset or a later reservation could
    // reuse a cursor left over from before this logout.
    resetNonceSequencer();
    return true;
  }

  async signMessage(message: Message) {
    const _privateKey = await this._getPrivateKey('signMessage');

    const signer = new UserSigner(UserSecretKey.fromString(_privateKey));
    const messageComputer = new MessageComputer();

    const messageToSign = new Uint8Array(
      messageComputer.computeBytesForSigning(message)
    );

    const signature = await signer.sign(new Uint8Array(messageToSign));
    message.signature = new Uint8Array(signature);

    return message;
  }

  protected async _getPrivateKey(action: string): Promise<string> {
    if (!privateKey) {
      const result = await this.showReloginPanel();

      if (!result.privateKey) {
        await this.logout();
        const throwError = notInitializedError(action);
        return throwError();
      }

      privateKey = result.privateKey;
    }
    return privateKey;
  }

  protected abstract showLoginPanel(): Promise<{
    address: string;
    privateKey: string;
    [key: string]: any;
  }>;

  protected abstract showReloginPanel(): Promise<{
    privateKey: string;
    [key: string]: any;
  }>;

  protected abstract handleLoginResult(result: any): void;

  protected abstract encodeMessage(message: string): Uint8Array;

  protected abstract formatSignature(signature: Uint8Array): string;
}
