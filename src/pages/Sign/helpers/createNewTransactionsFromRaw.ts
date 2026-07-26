import { Transaction } from 'lib';
import {
  CreateNewTransactionsFromRawParamsType,
  prepareRawTransactions
} from './prepareRawTransactions';

/**
 * Builds sdk-core `Transaction` instances from raw hook payloads. v4's
 * `newTransaction` helper was removed in v5; `Transaction.newFromPlainObject`
 * (v15) is the equivalent for plain-object -> Transaction.
 */
export const createNewTransactionsFromRaw = ({
  address,
  chainId,
  transactions
}: CreateNewTransactionsFromRawParamsType): Transaction[] => {
  const preparedRawTransactions = prepareRawTransactions({
    address,
    chainId,
    transactions
  });

  return preparedRawTransactions.map((tx) =>
    Transaction.newFromPlainObject(tx)
  );
};
