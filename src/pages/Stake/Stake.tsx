import { useMemo, useState } from 'react';
import {
  faArrowLeft,
  faSort,
  faSortDown,
  faSortUp
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import BigNumber from 'bignumber.js';
import { useNavigate } from 'react-router-dom';
import { useSendTransactions } from 'hooks';
import {
  Address,
  DelegationTransactionsFactory,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount, parseAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import {
  IdentityType,
  useGetIdentitiesQuery,
  useGetNetworkDelegationQuery,
  useGetProvidersQuery
} from 'redux/endpoints';
import { AuthRedirectWrapper } from 'wrappers';

type SortKey = 'name' | 'percent' | 'stake' | 'apr' | 'fee';
type SortDirection = 'asc' | 'desc';

const truncateAddress = (address: string) =>
  `${address.slice(0, 15)}...${address.slice(-8)}`;

export const Stake = () => {
  const navigate = useNavigate();
  const {
    network: { chainId, egldLabel, decimals }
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
      const factory = new DelegationTransactionsFactory({
        config: new TransactionsFactoryConfig({ chainID: chainId })
      });
      const transaction = await factory.createTransactionForDelegating(
        new Address(address),
        {
          delegationContract: new Address(selectedProvider),
          amount: BigInt(parseAmount(amount, numDecimals))
        }
      );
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
        name: identity?.name || truncateAddress(provider.provider),
        avatar: identity?.avatar,
        percent,
        stake: lockedBn,
        apr: provider.apr,
        fee: provider.serviceFee
      };
    });
  }, [providers, identityByKey, networkLocked]);

  const filteredRows = rows.filter(
    (row) =>
      row.name.toLowerCase().includes(search.toLowerCase()) ||
      row.provider.toLowerCase().includes(search.toLowerCase())
  );

  const sortedRows = [...filteredRows].sort((a, b) => {
    let diff = 0;

    if (sortKey === 'name') {
      diff = a.name.localeCompare(b.name);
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

  const SortHeader = ({
    label,
    sortKeyValue
  }: {
    label: string;
    sortKeyValue: SortKey;
  }) => (
    <button
      className='flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-300'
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
        className='h-3 w-3'
      />
    </button>
  );

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center gap-4'>
          <button
            aria-label='Back'
            className='flex h-10 w-10 items-center justify-center rounded-full border border-neutral-700 text-neutral-300 hover:text-neutral-100'
            onClick={() => navigate(RouteNamesEnum.dashboard)}
            type='button'
          >
            <FontAwesomeIcon icon={faArrowLeft} className='h-4 w-4' />
          </button>
          <h1 className='text-3xl font-semibold text-neutral-100'>
            Stake {egldLabel}
          </h1>
        </div>

        {step === 'select' && (
          <div className='flex flex-col gap-6 lg:flex-row'>
            <div className='flex flex-col gap-3 lg:w-72'>
              <div className='flex h-8 w-8 items-center justify-center rounded-full border border-neutral-600 text-sm text-neutral-300'>
                1
              </div>
              <h2 className='text-xl font-semibold text-neutral-100'>
                Choose Staking Provider
              </h2>
              <p className='text-sm text-neutral-500'>
                Delegate your {egldLabel} to a provider and receive rewards for
                staking and locking your tokens.
              </p>
              <div className='mt-2 flex items-center gap-2 text-xs text-neutral-500'>
                <input disabled type='checkbox' />
                Show providers affecting the Nakamoto Coefficient
              </div>
            </div>

            <div className='flex flex-1 flex-col gap-4'>
              <input
                className='rounded-low border border-neutral-700 bg-neutral-950 px-4 py-3 text-sm text-neutral-200 placeholder-neutral-600'
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${
                  providers?.length ?? 0
                } Staking Providers`}
                value={search}
              />

              <div className='rounded-medium bg-neutral-900'>
                <div className='grid grid-cols-[1fr_repeat(4,minmax(0,0.7fr))] gap-4 border-b border-neutral-800 px-4 py-3'>
                  <SortHeader label='Name' sortKeyValue='name' />
                  <SortHeader label='% of Total Stake' sortKeyValue='percent' />
                  <SortHeader label='Stake' sortKeyValue='stake' />
                  <SortHeader label='APR' sortKeyValue='apr' />
                  <SortHeader label='Fee' sortKeyValue='fee' />
                </div>
                <div className='max-h-[32rem] overflow-y-auto'>
                  {sortedRows.map((row) => (
                    <label
                      key={row.provider}
                      className='grid cursor-pointer grid-cols-[1fr_repeat(4,minmax(0,0.7fr))] items-center gap-4 border-b border-neutral-850 px-4 py-3 text-sm last:border-b-0 hover:bg-neutral-850'
                    >
                      <div className='flex items-center gap-2'>
                        <input
                          checked={selectedProvider === row.provider}
                          className='h-4 w-4'
                          name='provider'
                          onChange={() => setSelectedProvider(row.provider)}
                          type='radio'
                        />
                        {row.avatar ? (
                          <img
                            src={row.avatar}
                            alt={row.name}
                            className='h-5 w-5 rounded-full'
                          />
                        ) : (
                          <span className='flex h-5 w-5 items-center justify-center rounded-full bg-neutral-700 text-[10px] text-neutral-300'>
                            E
                          </span>
                        )}
                        <span className='truncate text-neutral-200'>
                          {row.name}
                        </span>
                      </div>
                      <span className='text-neutral-400'>
                        {row.percent.toFixed(2)}%
                      </span>
                      <span className='text-neutral-200'>
                        {formatAmount({
                          input: row.stake.toFixed(0),
                          decimals: decimals ? Number(decimals) : 18,
                          digits: 0,
                          addCommas: true,
                          showLastNonZeroDecimal: false
                        })}{' '}
                        {egldLabel}
                      </span>
                      <span className='text-neutral-400'>
                        {row.apr > 0 ? `${row.apr.toFixed(2)}%` : '0%'}
                      </span>
                      <span className='text-neutral-400'>
                        {row.fee.toFixed(0)}%
                      </span>
                    </label>
                  ))}
                  {!isLoadingProviders && sortedRows.length === 0 && (
                    <div className='px-4 py-6 text-center text-sm text-neutral-500'>
                      No providers match your search.
                    </div>
                  )}
                </div>
              </div>

              <button
                className='rounded-low bg-brand py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                disabled={!selectedProvider}
                onClick={() => setStep('amount')}
                type='button'
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {step === 'amount' && selectedProvider && (
          <div className='flex flex-col gap-6 lg:flex-row'>
            <div className='flex flex-col gap-3 lg:w-72'>
              <div className='flex h-8 w-8 items-center justify-center rounded-full border border-neutral-600 text-sm text-neutral-300'>
                2
              </div>
              <h2 className='text-xl font-semibold text-neutral-100'>
                Enter Amount
              </h2>
              <p className='text-sm text-neutral-500'>
                Delegating to{' '}
                <span className='text-neutral-300'>
                  {rows.find((row) => row.provider === selectedProvider)
                    ?.name ?? truncateAddress(selectedProvider)}
                </span>
                . Your balance is{' '}
                <span className='text-neutral-300'>
                  {balance.toFixed(4)} {egldLabel}
                </span>
                .
              </p>
            </div>

            <div className='flex flex-1 flex-col gap-4'>
              <div className='max-w-sm rounded-medium bg-neutral-900 p-6'>
                <label className='flex flex-col gap-1 text-xs text-neutral-500'>
                  Amount ({egldLabel})
                  <div className='relative'>
                    <input
                      autoFocus
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder='0'
                      className='w-full rounded-low border border-neutral-700 bg-neutral-950 px-3 py-2 pr-12 text-sm text-neutral-200 placeholder-neutral-600'
                    />
                    <button
                      type='button'
                      onClick={() => setAmount(balance.toFixed())}
                      className='absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-brand hover:opacity-80'
                    >
                      MAX
                    </button>
                  </div>
                </label>

                {formError && (
                  <div className='mt-4 rounded-low bg-danger-950 px-4 py-3 text-sm text-danger-300'>
                    {formError}
                  </div>
                )}
              </div>

              <div className='flex max-w-sm gap-3'>
                <button
                  className='flex-1 rounded-low border border-neutral-700 py-3 text-sm font-semibold text-neutral-300 hover:bg-neutral-900'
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
                  className='flex-1 rounded-low bg-brand py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                  onClick={handleDelegate}
                  disabled={transactionStatus === 'pending'}
                  type='button'
                >
                  {transactionStatus === 'pending' ? 'Staking...' : 'Stake'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
