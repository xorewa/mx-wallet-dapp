import { InterpretedTransactionType } from '@multiversx/sdk-dapp/out/types/serverTransactions.types';
import classNames from 'classnames';
import { FormatAmount } from 'components';
import { ExplorerLink, Trim } from 'components/sdkDapp.components';
import { WithClassnameType } from 'types';

/**
 * Local `TransactionRow` — v5-native replacement for the v4
 * `TransactionsTable/components/TransactionRow` (removed in sdk-dapp v5). Renders a
 * single `<tr>` for the Dashboard transactions table, keyed off an
 * `InterpretedTransactionType` produced by `getInterpretedTransaction` (v5, which
 * the wallet already uses). Columns mirror the v4 row: TxHash, Age, Shard, From,
 * To, Method, Value. The interpreted `links.*` are full explorer URLs (built with
 * `explorerAddress` by the controller), so they feed `MvxExplorerLink`'s `link` prop.
 */

export interface TransactionRowPropsType extends WithClassnameType {
  transaction: InterpretedTransactionType;
}

export const TransactionRow = ({
  transaction,
  className
}: TransactionRowPropsType) => {
  const { transactionDetails, links } = transaction;
  const direction = transactionDetails.direction;

  return (
    <tr className={classNames(className)}>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <ExplorerLink
          link={links.transactionLink ?? ''}
          class='text-blue-600 hover:underline'
        >
          <Trim text={transaction.txHash} />
        </ExplorerLink>
      </td>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <span title={transactionDetails.age.tooltip}>
          {transactionDetails.age.timeAgo}
        </span>
      </td>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <ExplorerLink
          link={links.senderShardLink ?? ''}
          class='text-blue-600 hover:underline'
        >
          {transaction.senderShard}
        </ExplorerLink>
        {' → '}
        <ExplorerLink
          link={links.receiverShardLink ?? ''}
          class='text-blue-600 hover:underline'
        >
          {transaction.receiverShard}
        </ExplorerLink>
      </td>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <ExplorerLink
          link={links.senderLink ?? ''}
          class='text-blue-600 hover:underline'
        >
          <Trim text={transaction.sender} />
        </ExplorerLink>
      </td>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <ExplorerLink
          link={links.receiverLink ?? ''}
          class='text-blue-600 hover:underline'
        >
          <Trim text={transaction.receiver} />
        </ExplorerLink>
      </td>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <span title={transactionDetails.method.actionDescription}>
          {transactionDetails.method.name}
        </span>
      </td>
      <td className='px-4 py-3 text-sm whitespace-nowrap'>
        <FormatAmount
          value={transaction.value}
          showLabel
          className={classNames({
            'text-green-600': direction === 'In',
            'text-gray-700': direction !== 'In'
          })}
        />
      </td>
    </tr>
  );
};
