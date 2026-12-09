import { useEffect, useRef, useState } from 'react';
import { useSendTransactions } from 'hooks';
import { formatAmount } from 'lib/sdkDappUtils';
import {
  AccountDelegationType,
  useGetAccountDelegationQuery,
  useGetNetworkDelegationQuery,
  useGetProvidersQuery
} from 'redux/endpoints';
import {
  createStakePositionTransaction,
  stakeCapabilities,
  StakeAction
} from './stakePosition';

const labels: Record<StakeAction, string> = {
  unstake: 'Unstake',
  claim: 'Claim rewards',
  redelegate: 'Stake rewards',
  withdraw: 'Finalize withdrawal'
};
const actionButton =
  'rounded-lg border border-canopy-line px-3 py-2 text-sm hover:border-brand disabled:opacity-50';

export const StakePositions = ({
  address,
  chainId,
  decimals,
  currency
}: {
  address: string;
  chainId: string;
  decimals: number;
  currency: string;
}) => {
  const positions = useGetAccountDelegationQuery(address, { skip: !address });
  const { refetch: refetchPositions } = positions;
  const providers = useGetProvidersQuery();
  const delegation = useGetNetworkDelegationQuery();
  const { sendTransactions, transactionStatus, resetTransactionStatus } =
    useSendTransactions();
  const [review, setReview] = useState<{
    position: AccountDelegationType;
    action: StakeAction;
  }>();
  const [amount, setAmount] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const active = useRef(true);
  const lock = useRef(false);
  const busy = submitting || transactionStatus === 'pending';

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    if (transactionStatus === 'success') {
      void refetchPositions();
    }
  }, [transactionStatus, refetchPositions]);
  const display = (input: string) =>
    formatAmount({
      input,
      decimals,
      digits: Math.min(decimals, 6),
      showLastNonZeroDecimal: true
    }) +
    ' ' +
    currency;

  const start = (position: AccountDelegationType, action: StakeAction) => {
    setReview({ position, action });
    setAmount('');
    setAcknowledged(false);
    setError('');
    resetTransactionStatus();
  };

  const confirm = async () => {
    if (!review || busy || lock.current) return;
    lock.current = true;
    setSubmitting(true);
    setError('');
    try {
      if (review.action === 'unstake' && !acknowledged)
        throw new Error('Confirm the withdrawal cooldown before unstaking.');
      const freshPositions = await positions.refetch().unwrap();
      const freshPosition = freshPositions.find(
        (position) =>
          position.contract === review.position.contract &&
          position.address === address
      );
      if (!freshPosition)
        throw new Error('The staking position is no longer available.');
      const freshProvider =
        review.action === 'redelegate'
          ? (await providers.refetch().unwrap()).find(
              (provider) => provider.provider === freshPosition.contract
            )
          : providers.data?.find(
              (provider) => provider.provider === freshPosition.contract
            );
      const minimum =
        review.action === 'unstake'
          ? (await delegation.refetch().unwrap()).minDelegation
          : undefined;
      const transaction = await createStakePositionTransaction({
        address,
        position: freshPosition,
        provider: freshProvider,
        action: review.action,
        input: amount,
        decimals,
        minDelegation: minimum,
        chainId
      });
      if (!active.current) return;
      const session = await sendTransactions([transaction]);
      if (active.current && session) setReview(undefined);
    } catch (caught) {
      if (active.current)
        setError(
          caught instanceof Error
            ? caught.message
            : 'Unable to prepare staking operation.'
        );
    } finally {
      lock.current = false;
      if (active.current) setSubmitting(false);
    }
  };

  return (
    <section className='mb-6 rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5'>
      <div className='flex items-center justify-between gap-3'>
        <h2 className='text-lg font-semibold'>Your staking positions</h2>
        <button
          className={actionButton}
          type='button'
          disabled={busy || positions.isFetching}
          onClick={() => void positions.refetch()}
        >
          Refresh
        </button>
      </div>
      {positions.isLoading && <p>Loading your delegations…</p>}
      {positions.isError && (
        <p role='alert'>
          Your staking positions could not be loaded. Try again.
        </p>
      )}
      {positions.currentData?.length === 0 && (
        <p className='text-canopy-offDim'>No staking positions found.</p>
      )}
      {positions.currentData?.map((position) => {
        const provider = providers.data?.find(
          (item) => item.provider === position.contract
        );
        let capabilities: ReturnType<typeof stakeCapabilities>;
        try {
          capabilities = stakeCapabilities(position, provider);
        } catch {
          return (
            <p key={position.contract} role='alert'>
              Incomplete staking data for {position.contract}.
            </p>
          );
        }
        return (
          <article
            key={position.contract}
            className='mt-3 border-t border-canopy-line pt-3'
          >
            <h3 className='break-all font-medium'>
              {provider?.identity ?? position.contract}
            </h3>
            <p className='text-xs break-all text-canopy-offDim'>
              {position.contract}
            </p>
            <div className='my-3 grid gap-3 sm:grid-cols-3'>
              <div>
                <p className='text-xs text-canopy-offDim'>Active stake</p>
                <p>{display(position.userActiveStake)}</p>
              </div>
              <div>
                <p className='text-xs text-canopy-offDim'>Claimable rewards</p>
                <p>{display(position.claimableRewards)}</p>
              </div>
              <div>
                <p className='text-xs text-canopy-offDim'>
                  Available to withdraw
                </p>
                <p>{display(position.userUnBondable)}</p>
              </div>
            </div>
            {position.userUndelegatedList?.map((pending, index) => (
              <p key={index} className='text-sm text-canopy-offDim'>
                Pending unstake: {display(pending.amount)} ·{' '}
                {pending.seconds === 0
                  ? 'Ready to finalize'
                  : pending.seconds + ' seconds left'}
              </p>
            ))}
            <div className='mt-3 flex flex-wrap gap-2'>
              {(Object.keys(labels) as StakeAction[]).map((action) => (
                <button
                  key={action}
                  className={actionButton}
                  type='button'
                  disabled={!capabilities[action] || busy || Boolean(review)}
                  onClick={() => start(position, action)}
                >
                  {labels[action]}
                </button>
              ))}
            </div>
          </article>
        );
      })}
      {review && (
        <form
          className='mt-4 border-t border-canopy-line pt-4'
          onSubmit={(event) => {
            event.preventDefault();
            void confirm();
          }}
        >
          <h3 className='font-semibold'>Review: {labels[review.action]}</h3>
          <p className='break-all'>{review.position.contract}</p>
          {review.action === 'unstake' ? (
            <>
              <label className='block mt-3' htmlFor='unstake-amount'>
                Amount to unstake ({currency})
              </label>
              <input
                className='rounded-lg border border-canopy-line bg-canopy-bg3 p-2 w-full'
                id='unstake-amount'
                inputMode='decimal'
                value={amount}
                required
                disabled={busy}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setError('');
                }}
              />
              <label className='mt-3 flex items-start gap-2 text-sm'>
                <input
                  type='checkbox'
                  checked={acknowledged}
                  disabled={busy}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                />{' '}
                I understand that unstaking starts a cooldown before the funds
                can be withdrawn.
              </label>
            </>
          ) : (
            <p className='mt-2 text-sm'>
              This operation applies to all currently available{' '}
              {review.action === 'withdraw' ? 'withdrawable funds' : 'rewards'}{' '}
              for this provider.
            </p>
          )}
          <div className='mt-3 flex gap-3'>
            <button
              className='rounded-lg bg-brand px-4 py-2 text-neutral-900 disabled:opacity-50'
              type='submit'
              disabled={
                busy ||
                (review.action === 'unstake' && (!amount || !acknowledged))
              }
            >
              Confirm and sign
            </button>
            <button
              type='button'
              className={actionButton}
              disabled={busy}
              onClick={() => {
                setReview(undefined);
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role='alert' className='mt-3'>
          {error}
        </p>
      )}
      {transactionStatus === 'success' && (
        <p role='status'>Staking operation confirmed.</p>
      )}
      {transactionStatus === 'fail' && (
        <p role='alert'>Staking operation unsuccessful.</p>
      )}
    </section>
  );
};
