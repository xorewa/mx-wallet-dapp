import { useMemo, useState } from 'react';
import {
  faArrowLeft,
  faCircleInfo,
  faMagnifyingGlass,
  faSort,
  faSortDown,
  faSortUp
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import classNames from 'classnames';
import { useNavigate } from 'react-router-dom';
import { useSendTransactions } from 'hooks';
import {
  Address,
  DelegationTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { GAS_PRICE, useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import {
  IdentityType,
  useGetIdentitiesQuery,
  useGetNetworkDelegationQuery,
  useGetProvidersQuery
} from 'redux/endpoints';
import { isExtremeApr } from 'utils';
import { AuthRedirectWrapper } from 'wrappers';
import { STAKE_ACTION_GAS, readStakeAmount } from './stakePosition';
import { StakePositions } from './StakePositions';

type SortKey = 'name' | 'percent' | 'stake' | 'apr' | 'fee';
type SortDirection = 'asc' | 'desc';

const truncateAddress = (address: string) =>
  `${address.slice(0, 15)}...${address.slice(-8)}`;

// Section F / "both steps, one column": every field label here is the same
// 11px mono-caps recipe Section B established for Send -- kept as a local
// const rather than importing SendForm's (that one is scoped to a modal's
// dark wells; this page's own labels don't need the well styling half of
// it, just the color/size/tracking).
const fieldLabelClassName =
  'font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim';

export const Stake = () => {
  const navigate = useNavigate();
  const {
    network: { chainId, egldLabel, decimals, apiAddress }
  } = useGetNetworkConfig();
  const { address, account } = useGetAccountInfo();
  const numDecimals = decimals ? Number(decimals) : 18;
  const { data: providers, isLoading: isLoadingProviders } =
    useGetProvidersQuery();
  const { data: identities } = useGetIdentitiesQuery();
  const { data: networkDelegation } = useGetNetworkDelegationQuery();
  const { sendTransactions, transactionStatus } = useSendTransactions({
    redirectRoute: RouteNamesEnum.dashboard
  });

  const [search, setSearch] = useState('');
  const [onlyDecentralizing, setOnlyDecentralizing] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('stake');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [step, setStep] = useState<'select' | 'amount'>('select');
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');

  const balance = new BigNumber(
    formatAmount({
      input: account.balance,
      decimals: numDecimals,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );

  const delegateGasLimit = STAKE_ACTION_GAS;
  const delegateFee = formatAmount({
    input: new BigNumber(delegateGasLimit.toString())
      .multipliedBy(GAS_PRICE)
      .toFixed(0),
    decimals: numDecimals,
    digits: 5,
    showLastNonZeroDecimal: false
  });

  const handleDelegate = async () => {
    setFormError('');

    if (!selectedProvider) {
      setFormError('Choose a staking provider first.');
      return;
    }

    const amountEgld = new BigNumber(amount || '0');
    if (amountEgld.isNaN() || amountEgld.isLessThanOrEqualTo(0)) {
      setFormError('Enter a valid amount to stake.');
      return;
    }
    if (amountEgld.isGreaterThan(balance)) {
      setFormError('Amount exceeds your current balance.');
      return;
    }

    try {
      const amountRaw = readStakeAmount(amount, numDecimals);
      if (
        networkDelegation?.minDelegation &&
        amountRaw < BigInt(networkDelegation.minDelegation)
      ) {
        throw new Error('Amount is below the minimum delegation.');
      }
      const requiredBalance = amountRaw + delegateGasLimit * BigInt(GAS_PRICE);
      if (requiredBalance > BigInt(account.balance)) {
        throw new Error('Insufficient balance for stake and transaction fee.');
      }
      const factory = new DelegationTransactionsFactory({
        config: new TransactionsFactoryConfig({ chainID: chainId })
      });
      const transaction = await factory.createTransactionForDelegating(
        new Address(address),
        {
          delegationContract: new Address(selectedProvider),
          amount: amountRaw
        }
      );
      transaction.gasLimit = delegateGasLimit;
      await sendTransactions([transaction]);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Could not build this transaction.'
      );
    }
  };

  const identityByKey = useMemo(() => {
    const map = new Map<string, IdentityType>();
    identities?.forEach((identity) => map.set(identity.identity, identity));
    return map;
  }, [identities]);

  const networkLocked = networkDelegation
    ? new BigNumber(networkDelegation.locked)
    : null;

  const rows = useMemo(() => {
    if (!providers) {
      return [];
    }

    return providers.map((provider) => {
      const identity = provider.identity
        ? identityByKey.get(provider.identity)
        : undefined;
      const lockedBn = new BigNumber(provider.locked);
      const percent =
        networkLocked && networkLocked.isGreaterThan(0)
          ? lockedBn.dividedBy(networkLocked).multipliedBy(100).toNumber()
          : 0;

      return {
        provider: provider.provider,
        name: identity?.name,
        avatar: identity?.avatar,
        percent,
        stake: lockedBn,
        apr: provider.apr,
        fee: provider.serviceFee
      };
    });
  }, [providers, identityByKey, networkLocked]);

  // "Only providers that improve decentralisation": real filter on real
  // data, not the decorative always-disabled checkbox this page shipped
  // with before (it did nothing regardless of its checked state). A
  // provider below the network's average per-provider share is, by
  // definition, one that isn't already concentrating stake -- delegating
  // there spreads it out rather than deepening an existing concentration.
  const averageSharePercent = rows.length > 0 ? 100 / rows.length : 0;

  const filteredRows = rows
    .filter(
      (row) =>
        (row.name ?? row.provider)
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        row.provider.toLowerCase().includes(search.toLowerCase())
    )
    .filter((row) => !onlyDecentralizing || row.percent < averageSharePercent);

  const sortedRows = [...filteredRows].sort((a, b) => {
    let diff = 0;

    if (sortKey === 'name') {
      diff = (a.name ?? a.provider).localeCompare(b.name ?? b.provider);
    } else if (sortKey === 'percent') {
      diff = a.percent - b.percent;
    } else if (sortKey === 'stake') {
      diff = a.stake.comparedTo(b.stake);
    } else if (sortKey === 'apr') {
      diff = a.apr - b.apr;
    } else {
      diff = a.fee - b.fee;
    }

    return sortDirection === 'asc' ? diff : -diff;
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('desc');
    }
  };

  const selectedRow = rows.find((row) => row.provider === selectedProvider);

  const SortHeader = ({
    label,
    sortKeyValue,
    align = 'left'
  }: {
    label: string;
    sortKeyValue: SortKey;
    align?: 'left' | 'right';
  }) => (
    <button
      className={classNames(
        'flex items-center gap-[5px] hover:text-canopy-off',
        { 'justify-end': align === 'right' }
      )}
      onClick={() => handleSort(sortKeyValue)}
      type='button'
    >
      {label}
      <FontAwesomeIcon
        icon={
          sortKey === sortKeyValue
            ? sortDirection === 'asc'
              ? faSortUp
              : faSortDown
            : faSort
        }
        className='h-2.5 w-2.5'
      />
    </button>
  );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col font-canopySans text-canopy-off'>
        <button
          type='button'
          onClick={() => navigate(RouteNamesEnum.dashboard)}
          className='mb-2 flex w-fit items-center gap-2 text-[13px] text-canopy-offDim hover:text-canopy-off'
        >
          <FontAwesomeIcon icon={faArrowLeft} className='h-[11px] w-[11px]' />
          Dashboard
        </button>

        <div className='mb-6 flex items-end justify-between'>
          <div>
            <h1 className='text-[28px] font-semibold text-canopy-off'>
              Stake {egldLabel}
            </h1>
            <p className='mt-1.5 text-sm text-canopy-offDim'>
              Delegate to a provider and earn rewards while your stake helps
              secure the network.
            </p>
          </div>
          <div
            className={classNames(
              fieldLabelClassName,
              'flex items-center gap-2.5'
            )}
          >
            <span
              className={classNames('flex items-center gap-[7px]', {
                'text-canopy-off': step === 'select',
                'text-canopy-offDim': step !== 'select'
              })}
            >
              <span
                className={classNames(
                  'flex h-5 w-5 items-center justify-center rounded-full text-[11px]',
                  step === 'select'
                    ? 'bg-brand text-neutral-900'
                    : 'bg-canopy-bg3 text-canopy-offDim'
                )}
              >
                1
              </span>
              Provider
            </span>
            <span className='h-px w-7 bg-neutral-700' />
            <span
              className={classNames('flex items-center gap-[7px]', {
                'text-canopy-off': step === 'amount',
                'text-canopy-offDim': step !== 'amount'
              })}
            >
              <span
                className={classNames(
                  'flex h-5 w-5 items-center justify-center rounded-full text-[11px]',
                  step === 'amount'
                    ? 'bg-brand text-neutral-900'
                    : 'bg-canopy-bg3 text-canopy-offDim'
                )}
              >
                2
              </span>
              Amount
            </span>
          </div>
        </div>

        {step === 'select' && (
          <>
            <StakePositions
              key={JSON.stringify([apiAddress, chainId, address])}
              address={address}
              chainId={chainId}
              decimals={numDecimals}
              currency={egldLabel}
            />
            <div className='mb-3 flex items-center gap-3'>
              <div className='relative flex-1'>
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  className='pointer-events-none absolute left-3.5 top-1/2 h-3 w-3 -translate-y-1/2 text-canopy-offDim'
                />
                <input
                  className='w-full rounded-[8px] border border-neutral-700 bg-neutral-950 py-[11px] pl-[38px] pr-3.5 text-sm text-canopy-off placeholder-canopy-offDim/60'
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${
                    providers?.length ?? 0
                  } providers by name or address`}
                  value={search}
                />
              </div>
              <label className='flex shrink-0 items-center gap-[9px] text-[13px] text-canopy-offDim'>
                <input
                  type='checkbox'
                  checked={onlyDecentralizing}
                  onChange={(event) =>
                    setOnlyDecentralizing(event.target.checked)
                  }
                  className='accent-brand'
                />
                Only providers that improve decentralisation
              </label>
            </div>

            <div className='rounded-[14px] border border-canopy-line bg-canopy-bg2'>
              <div className='grid grid-cols-[1.6fr_0.8fr_1fr_0.7fr_0.7fr] gap-4 border-b border-canopy-line px-[18px] py-3 font-canopyMono text-[11px] uppercase tracking-[0.06em] text-canopy-offDim'>
                <SortHeader label='Provider' sortKeyValue='name' />
                <SortHeader label='Network share' sortKeyValue='percent' />
                <SortHeader label='Total staked' sortKeyValue='stake' />
                <span className='flex items-center gap-[5px] text-canopy-off'>
                  APR
                  <FontAwesomeIcon icon={faSortDown} className='h-2.5 w-2.5' />
                </span>
                <SortHeader label='Fee' sortKeyValue='fee' align='right' />
              </div>
              <div className='max-h-[32rem] overflow-y-auto'>
                {sortedRows.map((row, index) => {
                  const isSelected = selectedProvider === row.provider;
                  const isExtreme = isExtremeApr(row.apr);

                  return (
                    <label
                      key={row.provider}
                      className={classNames(
                        'grid cursor-pointer grid-cols-[1.6fr_0.8fr_1fr_0.7fr_0.7fr] items-center gap-4 px-[18px] py-3.5 text-sm',
                        index > 0 && 'border-t border-canopy-line',
                        isSelected
                          ? 'bg-canopy-forest/[0.12] shadow-[inset_2px_0_0_#52c48a]'
                          : 'hover:bg-canopy-bg3'
                      )}
                    >
                      <span className='flex items-center gap-[11px] min-w-0'>
                        <input
                          checked={isSelected}
                          className='accent-brand'
                          name='provider'
                          onChange={() => setSelectedProvider(row.provider)}
                          type='radio'
                        />
                        {row.avatar ? (
                          <img
                            src={row.avatar}
                            alt={row.name ?? row.provider}
                            className='h-[26px] w-[26px] shrink-0 rounded-full'
                          />
                        ) : (
                          <span className='flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-canopy-bg3 text-[11px] font-medium text-canopy-offDim'>
                            {(row.name ?? row.provider).charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span className='min-w-0'>
                          <span className='block truncate font-medium text-canopy-off'>
                            {row.name ?? truncateAddress(row.provider)}
                          </span>
                          {!row.name && (
                            <span className='block font-canopyMono text-[11px] text-canopy-offDim'>
                              no identity registered
                            </span>
                          )}
                        </span>
                      </span>
                      <span className='text-canopy-offDim'>
                        {row.percent.toFixed(2)}%
                      </span>
                      <span className='text-canopy-off'>
                        {formatAmount({
                          input: row.stake.toFixed(0),
                          decimals: decimals ? Number(decimals) : 18,
                          digits: 0,
                          addCommas: true,
                          showLastNonZeroDecimal: false
                        })}{' '}
                        <span className='text-canopy-offDim'>{egldLabel}</span>
                      </span>
                      <span
                        className={classNames(
                          'flex items-center gap-[7px] font-medium',
                          row.apr > 0
                            ? 'text-success-400'
                            : 'text-canopy-offDim'
                        )}
                      >
                        {row.apr > 0 ? `${row.apr.toFixed(2)}%` : '0%'}
                        {isExtreme && (
                          <FontAwesomeIcon
                            icon={faCircleInfo}
                            title='Elevated due to low staking participation on this network'
                            className='h-[11px] w-[11px] text-[#e8a835]'
                          />
                        )}
                      </span>
                      <span className='text-right text-canopy-offDim'>
                        {row.fee.toFixed(0)}%
                      </span>
                    </label>
                  );
                })}
                {!isLoadingProviders && sortedRows.length === 0 && (
                  <div className='px-[18px] py-6 text-center text-sm text-canopy-offDim'>
                    No providers match your search.
                  </div>
                )}
              </div>
            </div>

            <div className='mt-5 flex items-center justify-between rounded-[14px] border border-canopy-line bg-canopy-bg2 px-5 py-[18px]'>
              <div className='flex items-center gap-3.5'>
                <span className={fieldLabelClassName}>Selected</span>
                {selectedRow ? (
                  <>
                    <span className='text-sm font-medium text-canopy-off'>
                      {selectedRow.name ??
                        truncateAddress(selectedRow.provider)}
                    </span>
                    <span className='rounded-full border border-canopy-forestDim bg-canopy-forest/[0.14] px-2.5 py-[3px] font-canopyMono text-[11px] text-brand-light'>
                      {selectedRow.apr > 0
                        ? `${selectedRow.apr.toFixed(2)}%`
                        : '0%'}{' '}
                      APR · {selectedRow.fee.toFixed(0)}% fee
                    </span>
                  </>
                ) : (
                  <span className='text-sm text-canopy-offDim'>
                    Choose a provider above
                  </span>
                )}
              </div>
              <button
                className='rounded-[8px] bg-brand px-6 py-[11px] text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                disabled={!selectedProvider}
                onClick={() => setStep('amount')}
                type='button'
              >
                Continue to amount
              </button>
            </div>
          </>
        )}

        {step === 'amount' && selectedRow && (
          <div className='mt-6 border-t border-canopy-line pt-6'>
            <div className={classNames(fieldLabelClassName, 'mb-3.5')}>
              Step 2 · Amount
            </div>
            <div className='w-full max-w-[420px] rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5'>
              <div className='mb-2 flex items-baseline justify-between'>
                <label className={fieldLabelClassName}>Amount to stake</label>
                <span className='text-[13px] text-canopy-offDim'>
                  Balance{' '}
                  <span className='text-canopy-off'>{balance.toFixed(4)}</span>
                </span>
              </div>
              <div className='relative'>
                <input
                  autoFocus
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder='0'
                  className='w-full rounded-[8px] border border-neutral-700 bg-neutral-950 py-3 pl-3.5 pr-16 text-xl font-medium text-canopy-off'
                />
                <button
                  type='button'
                  onClick={() => setAmount(balance.toFixed())}
                  className='absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full border border-canopy-lineStrong px-2.5 py-[3px] font-canopyMono text-[11px] font-medium uppercase text-brand hover:bg-canopy-bg3'
                >
                  Max
                </button>
              </div>

              <div className='mt-3.5 flex flex-col gap-[9px] border-t border-canopy-line pt-3.5 text-[13px]'>
                <div className='flex justify-between'>
                  <span className='text-canopy-offDim'>
                    Estimated rewards / year
                  </span>
                  <span className='text-success-400'>
                    {selectedRow.apr > 0 && Number(amount) > 0
                      ? `≈ ${((Number(amount) * selectedRow.apr) / 100).toFixed(
                          2
                        )} ${egldLabel}`
                      : `— ${egldLabel}`}
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-canopy-offDim'>Network fee</span>
                  <span className='text-canopy-off'>
                    {delegateFee} {egldLabel}
                  </span>
                </div>
              </div>

              {formError && (
                <div className='mt-3.5 rounded-[8px] border border-danger-600 bg-danger-950 px-3.5 py-3 text-sm text-danger-300'>
                  {formError}
                </div>
              )}

              <div className='mt-4 flex gap-2.5'>
                <button
                  className='flex-1 rounded-[8px] border border-canopy-lineStrong py-[11px] text-sm font-medium text-canopy-off hover:bg-canopy-bg3'
                  onClick={() => {
                    setStep('select');
                    setFormError('');
                  }}
                  disabled={transactionStatus === 'pending'}
                  type='button'
                >
                  Back
                </button>
                <button
                  className='flex-[2] rounded-[8px] bg-brand py-[11px] text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                  onClick={handleDelegate}
                  disabled={transactionStatus === 'pending'}
                  type='button'
                >
                  {transactionStatus === 'pending'
                    ? 'Staking…'
                    : `Stake ${amount || 0} ${egldLabel}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
