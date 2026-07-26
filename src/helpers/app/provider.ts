import {
  Transaction,
  TransactionComputer,
  UserSecretKey,
  UserSigner,
  getAddress,
  Message,
  MessageComputer
} from 'lib';
import { setKeystoreLogin } from 'redux/slices/account';
import { store as reduxStore } from 'redux/store';

let privateKey: string | null = null;

export const setProviderPrivateKey = (key: typeof privateKey) =>
  (privateKey = key);

const notInitializedError = (caller: string) => () => {
  throw new Error(`Unable to perform ${caller}, Provider not initialized`);
};

/**
 * Local provider contract — only the surface `PrivateKeyCheckWrapper` and the
 * account slice actually use. v5 sdk-dapp removed the `IDappProvider` interface
 * (and `initApp`/`ProviderFactory` own the real active provider, cf. M2.3
 * `FileLoginProvider`); this object exists solely to gate the keystore/PEM
 * unlock-modal flow (`isInitialized`) and sign with the in-memory file private key.
 */
interface FileProviderType {
  init: () => Promise<boolean>;
  logout: () => Promise<boolean>;
  isInitialized: () => boolean;
  isConnected: () => boolean;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
  signMessage: (message: Message) => Promise<Message>;
  signTransactions: (transactions: Transaction[]) => Promise<Transaction[]>;
}

export const provider: FileProviderType = {
  init: async () => {
    const address = getAddress();
    return Boolean(address);
  },
  logout: () => {
    // eslint-disable-next-line
    const storeObject = require('redux/store');
    const store: typeof reduxStore = storeObject.store;
    store.dispatch(
      setKeystoreLogin({
        keystoreFile: '',
        privateKey: ''
      })
    );
    setProviderPrivateKey(null);
    return new Promise((resolve, reject) => {
      if (privateKey) {
        reject('Unable to perform logout');
      } else {
        resolve(true);
      }
    });
  },
  isInitialized: () => Boolean(privateKey),
  isConnected: () => false,
  signTransaction: async (transaction: Transaction) => {
    if (!privateKey) {
      const throwError = notInitializedError('signTransaction');
      return throwError();
    }

    const signer = new UserSigner(UserSecretKey.fromString(privateKey));
    const transactionComputer = new TransactionComputer();
    const signature = await signer.sign(
      transactionComputer.computeBytesForSigning(transaction)
    );
    transaction.signature = new Uint8Array(signature);

    return transaction;
  },

  signMessage: async (message: Message) => {
    if (!privateKey) {
      const throwError = notInitializedError('signMessage');
      return throwError();
    }

    const signer = new UserSigner(UserSecretKey.fromString(privateKey));
    const messageComputer = new MessageComputer();

    const messageToSign = new Uint8Array(
      messageComputer.computeBytesForSigning(message)
    );

    const signature = await signer.sign(Buffer.from(messageToSign));
    message.signature = new Uint8Array(signature);

    return message;
  },
  signTransactions: async (transactions: Transaction[]) => {
    if (!privateKey) {
      const throwError = notInitializedError('signTransactions');
      return throwError();
    }
    const signedTransactions: Transaction[] = [];
    const signer = new UserSigner(UserSecretKey.fromString(privateKey));
    const transactionComputer = new TransactionComputer();

    for (const transaction of transactions) {
      const signature = await signer.sign(
        transactionComputer.computeBytesForSigning(transaction)
      );

      transaction.signature = new Uint8Array(signature);
      signedTransactions.push(transaction);
    }

    return signedTransactions;
  }
};
