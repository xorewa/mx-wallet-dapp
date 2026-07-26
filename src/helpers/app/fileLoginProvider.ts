import {
  Address,
  Message,
  MessageComputer,
  Transaction,
  TransactionComputer,
  UserSecretKey,
  UserSigner
} from '@multiversx/sdk-core';
import type { IProvider } from '@multiversx/sdk-dapp/out/providers/types/providerFactory.types';
import type { IDAppProviderAccount } from '@multiversx/sdk-dapp-utils/out/models/dappProviderBase';

export const FILE_LOGIN_PROVIDER_TYPE = 'fileLogin';

// Private key staged by the keystore/PEM modals before `ProviderFactory.create` runs.
// Held in module memory only (session-scoped; never persisted).
let pendingPrivateKey: string | null = null;

/** Stage the file's private key so `ProviderFactory.create` can build the provider. */
export const stageFileLoginPrivateKey = (privateKey: string) => {
  pendingPrivateKey = privateKey;
};

/**
 * v5 custom IProvider for keystore/PEM (file) login. The private key is held in
 * memory only (session-scoped; never persisted by the provider). The framework's
 * `DappProvider.login` → `loginWithNativeToken` fetches the nativeAuth login token,
 * calls `login({token})`, and persists the session from the returned {address, signature}
 * — the provider only has to sign.
 */
export class FileLoginProvider implements IProvider {
  private readonly signer: UserSigner;
  private account: IDAppProviderAccount | null = null;
  private initialized = false;

  constructor(privateKey: string) {
    this.signer = new UserSigner(UserSecretKey.fromString(privateKey));
  }

  init = async (): Promise<boolean> => {
    this.initialized = true;
    return true;
  };

  isInitialized = (): boolean => this.initialized;

  isConnected = (): boolean => Boolean(this.account);

  getType = () => FILE_LOGIN_PROVIDER_TYPE;

  getAccount = (): IDAppProviderAccount | null => this.account;

  setAccount = (account: IDAppProviderAccount): void => {
    this.account = account;
  };

  getAddress = async (): Promise<string | undefined> =>
    this.account?.address ?? this.signer.getAddress().toBech32();

  /** Sign `${address}${token}{}` with the file private key (nativeAuth login). */
  login = async (options?: {
    callbackUrl?: string;
    token?: string;
  }): Promise<{ address: string; signature: string }> => {
    const address = this.signer.getAddress().toBech32();
    this.setAccount({ address });

    const token = options?.token ?? '';
    const message = `${address}${token}{}`;
    const signature = await this.signRawMessage(message, address);

    return { address, signature };
  };

  logout = async (): Promise<boolean> => {
    this.account = null;
    return true;
  };

  cancelLogin = (): void => undefined;

  signMessage = async (messageToSign: Message): Promise<Message> => {
    const computer = new MessageComputer();
    const bytes = computer.computeBytesForSigning(messageToSign);
    const signature = await this.signer.sign(Buffer.from(bytes));
    messageToSign.signature = new Uint8Array(signature);
    return messageToSign;
  };

  signTransaction = async (
    transaction: Transaction
  ): Promise<Transaction | undefined> => {
    const [signed] = await this.signTransactions([transaction]);
    return signed;
  };

  signTransactions = async (
    transactions: Transaction[]
  ): Promise<Transaction[]> => {
    const computer = new TransactionComputer();
    const signed: Transaction[] = [];

    for (const transaction of transactions) {
      const bytes = computer.computeBytesForSigning(transaction);
      transaction.signature = new Uint8Array(
        await this.signer.sign(Buffer.from(bytes))
      );
      signed.push(transaction);
    }

    return signed;
  };

  private signRawMessage = async (
    message: string,
    address: string
  ): Promise<string> => {
    const msg = new Message({
      address: new Address(address),
      data: new Uint8Array(Buffer.from(message))
    });
    const signed = await this.signMessage(msg);
    return Buffer.from(signed.signature ?? []).toString('hex');
  };
}

/** Factory entry consumed by `initApp`'s `customProviders` / `ProviderFactory.create`. */
export const fileLoginCustomProvider = {
  name: 'Keystore / PEM',
  type: FILE_LOGIN_PROVIDER_TYPE,
  constructor: async (): Promise<IProvider> => {
    const privateKey = pendingPrivateKey;
    if (!privateKey) {
      throw new Error('File login: no private key staged');
    }
    pendingPrivateKey = null;
    return new FileLoginProvider(privateKey);
  }
};
