import { useEffect, useRef, useState } from 'react';
import { useSendTransactions } from 'hooks';
import { Address, ApiNetworkProvider } from 'lib/sdkCore';
import { formatAmount } from 'lib/sdkDappUtils';
import {
  useGetValidatorKeysQuery,
  useGetValidatorStakeQuery
} from 'redux/endpoints';
import {
  availableValidatorStake,
  prepareValidatorKeyAction,
  prepareValidatorTokenAction,
  withdrawableValidatorStake,
  validatorKeyActions,
  ValidatorKeyAction,
  VALIDATOR_UNJAIL_FEE
} from '../helpers/validatorKeyActions';

const labels: Record<ValidatorKeyAction, string> = {
  unstake: 'Unstake',
  restake: 'Restake',
  unbond: 'Unbond',
  unjail: 'Unjail'
};
const button =
  'rounded-lg border border-canopy-line px-3 py-2 text-sm hover:border-brand disabled:opacity-50';

interface Props {
  address: string;
  apiAddress: string;
  chainId: string;
  decimals: number;
  currency: string;
  otherPending: boolean;
}

export const ValidatorKeyManagement = ({
  address,
  apiAddress,
  chainId,
  decimals,
  currency,
  otherPending
}: Props) => {
  const keys = useGetValidatorKeysQuery(
    { address, apiAddress },
    { skip: !address }
  );
  const stake = useGetValidatorStakeQuery(
    { address, apiAddress },
    { skip: !address }
  );
  const { refetch: refreshKeys } = keys;
  const { refetch: refreshStake } = stake;
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const [selected, setSelected] = useState<string[]>([]);
  const [review, setReview] = useState<
    | { action: ValidatorKeyAction; keys: string[] }
    | { action: 'unstakeTokens'; amount: string }
    | { action: 'withdrawTokens'; amount: bigint }
  >();
  const [tokenAmount, setTokenAmount] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const active = useRef(true);
  const lock = useRef(false);
  const otherPendingRef = useRef(otherPending);
  otherPendingRef.current = otherPending;
  const busy = processing || otherPending || transactionStatus === 'pending';

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (transactionStatus === 'success') {
      void refreshKeys();
      void refreshStake();
    }
  }, [transactionStatus, refreshKeys, refreshStake]);

  const startReview = (action: ValidatorKeyAction, candidates: string[]) => {
    if (busy || review || !candidates.length) return;
    setError('');
    resetTransactionStatus();
    setReview({ action, keys: candidates });
  };

  const confirm = async () => {
    if (!review || busy || lock.current) return;
    lock.current = true;
    setProcessing(true);
    setError('');
    try {
      const [currentKeys, currentStake, account] = await Promise.all([
        refreshKeys().unwrap(),
        refreshStake().unwrap(),
        new ApiNetworkProvider(apiAddress).getAccount(
          Address.newFromBech32(address)
        )
      ]);
      const tx =
        review.action === 'unstakeTokens' || review.action === 'withdrawTokens'
          ? await prepareValidatorTokenAction({
              address,
              chainId,
              action: review.action,
              snapshot: currentStake,
              keys: currentKeys,
              input: review.action === 'unstakeTokens' ? review.amount : '',
              decimals,
              reviewedWithdrawal:
                review.action === 'withdrawTokens' ? review.amount : undefined,
              now: Math.floor(Date.now() / 1000)
            })
          : await prepareValidatorKeyAction({
              address,
              chainId,
              action: review.action,
              selectedKeys: review.keys,
              currentKeys,
              totalStaked: currentStake.totalStaked,
              balance: account.balance.toString()
            });
      if (!active.current) return;
      if (otherPendingRef.current)
        throw new Error('Wait for the other validator operation to finish.');
      const session = await sendTransactions([tx]);
      if (active.current && session) {
        setReview(undefined);
        setSelected([]);
      }
    } catch (caught) {
      if (active.current)
        setError(
          caught instanceof Error
            ? caught.message
            : 'Unable to prepare validator operation.'
        );
    } finally {
      lock.current = false;
      if (active.current) setProcessing(false);
    }
  };
  const currentKeys = keys.currentData ?? [];
  const snapshot = stake.currentData;
  let available = 0n;
  let withdrawable = 0n;
  try {
    if (snapshot && keys.currentData) {
      available = availableValidatorStake(snapshot, currentKeys);
      withdrawable = withdrawableValidatorStake(
        snapshot,
        currentKeys,
        Math.floor(Date.now() / 1000)
      );
    }
  } catch {
    /* malformed or incomplete data disables token actions */
  }
  const display = (amount: string) =>
    formatAmount({
      input: amount,
      decimals,
      digits: decimals,
      showLastNonZeroDecimal: true
    }) +
    ' ' +
    currency;
  const startTokenReview = (action: 'unstakeTokens' | 'withdrawTokens') => {
    if (busy || review) return;
    resetTransactionStatus();
    setError('');
    if (action === 'unstakeTokens') setReview({ action, amount: tokenAmount });
    else setReview({ action, amount: withdrawable });
  };

  const eligibleSelections = (action: ValidatorKeyAction) =>
    currentKeys
      .filter(
        (key) =>
          selected.includes(key.blsKey) &&
          validatorKeyActions(key).includes(action)
      )
      .map((key) => key.blsKey);

  return (
    <section className='mt-5 rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5'>
      <div className='flex items-center justify-between gap-3'>
        <h2 className='text-lg font-semibold'>Manage validator keys</h2>
        <button
          className={button}
          type='button'
          disabled={busy || keys.isFetching}
          onClick={() => {
            void refreshKeys();
            void refreshStake();
          }}
        >
          Refresh
        </button>
      </div>
      {(keys.isLoading || stake.isLoading) && <p>Loading validator keys…</p>}
      {(keys.isError || stake.isError) && (
        <p role='alert'>
          Validator management data could not be loaded. Refresh to try again.
        </p>
      )}
      {keys.currentData?.length === 0 && (
        <p className='text-canopy-offDim'>No registered validator keys.</p>
      )}
      {currentKeys.map((key) => (
        <article
          key={key.blsKey}
          className='mt-3 border-t border-canopy-line pt-3'
        >
          <label className='flex items-start gap-2'>
            <input
              type='checkbox'
              disabled={busy || Boolean(review)}
              checked={selected.includes(key.blsKey)}
              onChange={(event) =>
                setSelected((previous) =>
                  event.target.checked
                    ? [...previous, key.blsKey]
                    : previous.filter((item) => item !== key.blsKey)
                )
              }
            />
            <span className='break-all font-canopyMono text-xs'>
              {key.blsKey}
            </span>
          </label>
          <p className='my-2 text-sm'>Status: {key.status}</p>
          {key.status === 'queued' && key.queueIndex !== undefined && (
            <p className='text-sm text-canopy-offDim'>
              Queue position: {key.queueIndex}/{key.queueSize}
            </p>
          )}
          {key.status === 'unStaked' &&
            Number(key.remainingUnBondPeriod) > 0 && (
              <p className='text-sm text-canopy-offDim'>
                Unbond cooldown: {key.remainingUnBondPeriod} rounds remaining
              </p>
            )}
          <div className='flex flex-wrap gap-2'>
            {validatorKeyActions(key).map((action) => (
              <button
                key={action}
                className={button}
                type='button'
                disabled={busy || Boolean(review) || stake.isError}
                onClick={() => startReview(action, [key.blsKey])}
              >
                {labels[action]}
              </button>
            ))}
          </div>
        </article>
      ))}
      {selected.length > 0 && (
        <div className='mt-4 flex flex-wrap gap-2'>
          {(Object.keys(labels) as ValidatorKeyAction[]).map((action) => {
            const candidates = eligibleSelections(action);
            return (
              <button
                className={button}
                type='button'
                key={action}
                disabled={
                  busy || Boolean(review) || !candidates.length || stake.isError
                }
                onClick={() => startReview(action, candidates)}
              >
                {labels[action]} selected ({candidates.length})
              </button>
            );
          })}
        </div>
      )}
      {snapshot && (
        <div className='mt-4 border-t border-canopy-line pt-4'>
          <h3 className='font-semibold'>Manage validator stake</h3>
          <p className='my-2'>Current stake: {display(snapshot.totalStaked)}</p>
          <p>Available to unstake: {display(available.toString())}</p>
          <label className='block mt-3' htmlFor='validator-unstake-amount'>
            Amount to unstake ({currency})
          </label>
          <input
            id='validator-unstake-amount'
            className='rounded-lg border border-canopy-line bg-canopy-bg3 p-2'
            inputMode='decimal'
            value={tokenAmount}
            onChange={(event) => setTokenAmount(event.target.value)}
            disabled={busy || Boolean(review)}
          />
          <button
            className={button + ' ml-2'}
            type='button'
            disabled={
              busy || Boolean(review) || !tokenAmount || available === 0n
            }
            onClick={() => startTokenReview('unstakeTokens')}
          >
            Review unstake amount
          </button>
          <p className='mt-3 text-sm'>
            Reducing stake below the amount required by active nodes can demote
            nodes. Funds enter the withdrawal cooldown.
          </p>
          {(snapshot.unstakedTokens ?? []).map((entry, index) => (
            <p key={index} className='mt-2 text-sm'>
              {display(entry.amount)} ·{' '}
              {entry.expires && entry.expires > Math.floor(Date.now() / 1000)
                ? 'Pending until ' +
                  new Date(entry.expires * 1000).toLocaleString()
                : 'Ready to withdraw'}
            </p>
          ))}
          <button
            className={button + ' mt-2'}
            type='button'
            disabled={busy || Boolean(review) || withdrawable === 0n}
            onClick={() => startTokenReview('withdrawTokens')}
          >
            Withdraw {display(withdrawable.toString())}
          </button>
        </div>
      )}
      {review && (
        <div className='mt-4 border-t border-canopy-line pt-4'>
          <h3 className='font-semibold'>
            {review.action === 'unstakeTokens'
              ? 'Review: Unstake ' + review.amount + ' ' + currency
              : review.action === 'withdrawTokens'
              ? 'Review: Withdraw ' + display(review.amount.toString())
              : 'Review: ' +
                labels[review.action] +
                ' ' +
                review.keys.length +
                ' validator key(s)'}
          </h3>
          {'keys' in review &&
            review.keys.map((key) => (
              <p key={key} className='my-1 break-all font-canopyMono text-xs'>
                {key}
              </p>
            ))}
          {review.action === 'unjail' && (
            <p className='mt-2'>
              Unjail fee:{' '}
              {formatAmount({
                input: (
                  VALIDATOR_UNJAIL_FEE * BigInt(review.keys.length)
                ).toString(),
                decimals,
                digits: decimals,
                showLastNonZeroDecimal: true
              })}{' '}
              {currency} (excluding transaction gas)
            </p>
          )}
          {review.action === 'unstake' && (
            <p className='mt-2'>
              Unstaking removes the selected keys from staking and starts the
              unbonding cooldown.
            </p>
          )}
          <div className='mt-3 flex gap-2'>
            <button
              type='button'
              className='rounded-lg bg-brand px-4 py-2 text-neutral-900 disabled:opacity-50'
              disabled={busy}
              onClick={() => void confirm()}
            >
              Confirm and sign
            </button>
            <button
              type='button'
              className={button}
              disabled={busy}
              onClick={() => {
                setReview(undefined);
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role='alert' className='mt-3'>
          {error}
        </p>
      )}
      {transactionStatus === 'success' && (
        <p role='status'>Validator operation confirmed.</p>
      )}
      {transactionStatus === 'fail' && (
        <p role='alert'>Validator operation unsuccessful.</p>
      )}
    </section>
  );
};
