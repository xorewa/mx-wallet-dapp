import { useState } from 'react';
import {
  faChevronRight,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSendTransactions } from 'hooks';
import {
  AccountTransactionsFactory,
  Address,
  TransactionsFactoryConfig
} from 'lib/sdkCore';
import {
  useGetAccount,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetNetworkStatsQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { AuthRedirectWrapper } from 'wrappers';

interface AccordionRowProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
}

// The reference site's expanded content for these two sections hasn't been
// verified yet, so only the collapsed row (title + chevron) is built here.
const AccordionRow = ({ title, isOpen, onToggle }: AccordionRowProps) => (
  <button
    className='flex w-full items-center justify-between border-t border-neutral-800 py-6 text-left first:border-t-0'
    onClick={onToggle}
    type='button'
  >
    <span className='text-2xl font-medium text-neutral-200'>{title}</span>
    <FontAwesomeIcon
      icon={faChevronRight}
      className={classNames('h-4 w-4 text-neutral-500 transition-transform', {
        'rotate-90': isOpen
      })}
    />
  </button>
);

export const Guardian = () => {
  const { address } = useGetAccount();
  const { account } = useGetAccountInfo();
  const {
    network: { chainId }
  } = useGetNetworkConfig();
  const { activeNetwork } = useSelector(networkSelector);
  const { data: networkStats } = useGetNetworkStatsQuery();
  const navigate = useNavigate();
  const location = useLocation();
  const { sendTransactions, transactionStatus } = useSendTransactions();
  const [openSection, setOpenSection] = useState<string | null>(null);

  const toggleSection = (section: string) =>
    setOpenSection((current) => (current === section ? null : section));

  const guardianAvailable = Boolean(activeNetwork.guardianServiceUrl);
  const hasPendingGuardian = Boolean(account.pendingGuardianAddress);
  const pendingActivationEpoch = account.pendingGuardianActivationEpoch ?? 0;
  const canActivate =
    hasPendingGuardian &&
    networkStats !== undefined &&
    networkStats.epoch >= pendingActivationEpoch;

  const openSetGuardian = () =>
    navigate(RouteNamesEnum.setGuardian, {
      state: { backgroundLocation: location }
    });

  const handleActivate = async () => {
    const factory = new AccountTransactionsFactory({
      config: new TransactionsFactoryConfig({ chainID: chainId })
    });
    const transaction = await factory.createTransactionForGuardingAccount(
      new Address(address)
    );
    await sendTransactions([transaction]);
  };

  const handleRemove = async () => {
    const factory = new AccountTransactionsFactory({
      config: new TransactionsFactoryConfig({ chainID: chainId })
    });
    // No `guardian` option -> owner-only signature, subject to the same
    // cooldown as SetGuardian. Works even if our guardian service is
    // unreachable, so this can never be blocked by our own infrastructure.
    const transaction = await factory.createTransactionForUnguardingAccount(
      new Address(address),
      {}
    );
    await sendTransactions([transaction]);
  };

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-6'>
        <div className='flex items-center gap-2 rounded-medium bg-neutral-825 px-6 py-4 text-sm text-neutral-400'>
          <FontAwesomeIcon icon={faShieldHalved} className='h-4 w-4' />
          Your account status:{' '}
          <span className='text-neutral-200'>
            {account.isGuarded ? 'guarded' : 'not guarded'}
          </span>
        </div>

        <div className='rounded-medium bg-neutral-950 p-8'>
          <h1 className='max-w-xl text-3xl font-semibold text-neutral-100'>
            Secure your wallet and funds with a 2-factor authentication
            guardian.
          </h1>

          {!guardianAvailable && !account.isGuarded && (
            <p className='mt-4 max-w-xl text-sm text-neutral-500'>
              Guardian isn&apos;t available on this network yet.
            </p>
          )}

          {account.isGuarded && (
            <>
              <p className='mt-4 max-w-xl text-sm text-neutral-500'>
                Removing your guardian is subject to a cooldown period before it
                takes effect, same as setting one. This works even if the
                guardian service itself is unreachable — it only needs your own
                signature.
                {!guardianAvailable &&
                  ' (Guardian setup is not available on this network, but removal still is — it never depends on our guardian service.)'}
              </p>
              <button
                onClick={handleRemove}
                disabled={transactionStatus === 'pending'}
                className='mt-6 rounded-low bg-neutral-800 px-5 py-3 text-sm font-semibold text-neutral-100 disabled:cursor-not-allowed disabled:opacity-60'
                type='button'
              >
                {transactionStatus === 'pending'
                  ? 'Removing...'
                  : 'Remove guardian'}
              </button>
            </>
          )}

          {guardianAvailable && !account.isGuarded && !hasPendingGuardian && (
            <button
              className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
              onClick={openSetGuardian}
              type='button'
            >
              Add a guardian to this wallet
            </button>
          )}

          {guardianAvailable && !account.isGuarded && hasPendingGuardian && (
            <>
              <p className='mt-4 max-w-xl text-sm text-neutral-500'>
                {canActivate
                  ? 'Your guardian cooldown period has passed — you can now activate it.'
                  : `Your guardian is set and pending activation at epoch ${pendingActivationEpoch}${
                      networkStats
                        ? ` (currently epoch ${networkStats.epoch})`
                        : ''
                    }.`}
              </p>
              <button
                onClick={handleActivate}
                disabled={!canActivate || transactionStatus === 'pending'}
                className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                type='button'
              >
                {transactionStatus === 'pending'
                  ? 'Activating...'
                  : 'Activate guardian'}
              </button>
            </>
          )}
        </div>

        <div className='rounded-medium bg-neutral-825 px-6'>
          <AccordionRow
            title='How it works'
            isOpen={openSection === 'how-it-works'}
            onToggle={() => toggleSection('how-it-works')}
          />
          <AccordionRow
            title='Other Guardian Options'
            isOpen={openSection === 'other-options'}
            onToggle={() => toggleSection('other-options')}
          />
        </div>
      </div>
    </AuthRedirectWrapper>
  );
};
