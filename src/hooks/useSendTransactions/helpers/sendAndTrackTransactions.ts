import { Transaction } from 'lib/sdkCore';
import {
  TransactionManager,
  TransactionsDisplayInfoType,
  getAccountProvider
} from 'lib/sdkDapp';

export type SendAndTrackTransactionsType = {
  transactions: Transaction[] | Transaction[][];
  options?: {
    disableToasts?: boolean;
    delayedGuardianRegistration?: boolean;
    transactionsDisplayInfo?: TransactionsDisplayInfoType;
    onSuccess?: (sessionId: string) => Promise<void>;
    onFail?: (sessionId: string) => Promise<void>;
  };
};

export const sendAndTrackTransactions = async ({
  transactions,
  options
}: SendAndTrackTransactionsType): Promise<string | null> => {
  const txManager = TransactionManager.getInstance();
  const provider = getAccountProvider();

  // Only the protocol-defined SetGuardian self-transaction can nominate a
  // guardian without the existing guardian's co-signature. The network
  // enforces its cooldown; every other operation keeps normal SDK signing.
  if (options?.delayedGuardianRegistration) {
    const transaction = transactions[0];
    if (
      transactions.length !== 1 ||
      Array.isArray(transaction) ||
      !transaction.sender.equals(transaction.receiver) ||
      transaction.value !== 0n ||
      !transaction.guardian.isEmpty() ||
      transaction.guardianSignature.length !== 0 ||
      !/^SetGuardian@[0-9a-fA-F]{64}@(?:[0-9a-fA-F]{2})+$/.test(
        Buffer.from(transaction.data).toString()
      )
    )
      return null;
  }

  // Support both single and batch transactions
  const signTxs = async (
    txs: Transaction[] | Transaction[][]
  ): Promise<Transaction[] | Transaction[][]> => {
    if (Array.isArray(txs[0])) {
      // Batch of batches
      return Promise.all(
        (txs as Transaction[][]).map((batch) =>
          provider.signTransactions(batch)
        )
      );
    } else {
      // Single batch
      return options?.delayedGuardianRegistration
        ? provider.signTransactions(txs as Transaction[], {
            skipGuardian: true
          })
        : provider.signTransactions(txs as Transaction[]);
    }
  };

  try {
    const signedTransactions = await signTxs(transactions);
    const sentTransactions = await txManager.send(signedTransactions);
    const sessionId = await txManager.track(sentTransactions, {
      transactionsDisplayInfo: options?.transactionsDisplayInfo,
      disableToasts: options?.disableToasts,
      onSuccess: options?.onSuccess,
      onFail: options?.onFail
    });

    return sessionId;
  } catch (error) {
    console.error(error);

    return null;
  }
};
