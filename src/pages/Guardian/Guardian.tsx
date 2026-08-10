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
  // Once a pending guardian's cooldown passes, the chain itself promotes it:
  // pendingGuardianAddress clears and activeGuardianAddress is populated --
  // isGuarded stays false until the separate GuardAccount transaction below
  // is sent. hasPendingGuardian alone goes false at that point even though
  // there's a real, ready-to-use guardian sitting there, which used to fall
  // through to the "Add a guardian" branch below and mint a whole new,
  // unnecessary registration (new OTP secret, new cooldown) instead of
  // offering the one real remaining action: activating what's already there.
  const hasActivatableGuardian =
    hasPendingGuardian || Boolean(account.activeGuardianAddress);
  const canActivate =
    hasActivatableGuardian &&
    (!hasPendingGuardian ||
      (networkStats !== undefined &&
        networkStats.epoch >= pendingActivationEpoch));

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
    const config = new TransactionsFactoryConfig({ chainID: chainId });
    // The SDK's default gasLimitUnguardAccount (250000, same as
    // SetGuardian/GuardAccount) isn't enough on this network -- confirmed
    // live: a real UnGuardAccount tx with the default-derived 321000 total
    // gas limit failed on-chain with "Not enough gas was sent in the
    // transaction" (hash be75d5f9...fdad), even though the gas SCHEDULE
    // constant for all three guardian ops is identical (250000) across every
    // gasScheduleV*.toml in this fork -- so it's not a stale config-table
    // value, it's that unguarding's actual execution (rewriting guardian
    // state) costs more at runtime than SetGuardian/GuardAccount's simpler
    // writes. Doubling the execution portion for real headroom.
    config.gasLimitUnguardAccount = config.gasLimitUnguardAccount * 2n;
    const factory = new AccountTransactionsFactory({ config });
    // Unlike SetGuardian, UnGuardAccount is NOT allowed to bypass guardian
    // co-signing at the protocol level (verified directly against
    // mx-chain-go's VerifyGuardian/IsSetGuardianCall -- only a literal
    // SetGuardian call gets that exemption). This transaction still needs
    // the active guardian's co-signature, applied automatically by
    // FileProvider.signTransactions() the same way as any other guarded
    // transaction -- removing a guardian genuinely depends on the guardian
    // service being reachable, it is not an owner-only recovery path.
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

              {/* Recovery path for a lost/inaccessible authenticator device:
                  registering a replacement guardian only needs this
                  account's own signature (verified against mx-chain-go --
                  SetGuardian is protocol-exempt from the current guardian's
                  co-signature even while already guarded), unlike Remove
                  above, which genuinely needs the very device that may be
                  lost. The replacement sits pending for the same cooldown as
                  any new guardian, then automatically becomes the active one
                  -- no further action needed once that passes.
                  account.activeGuardianAddress is redundant with isGuarded
                  in every reachable state (verified against mx-chain-go's
                  GuardAccount builtin: it refuses to set the guarded flag
                  unless GetActiveGuardian() already succeeds, so isGuarded
                  can never be true without one) -- kept explicit anyway so
                  this doesn't silently depend on that protocol guarantee
                  holding forever. */}
              {guardianAvailable &&
                account.activeGuardianAddress &&
                (hasPendingGuardian ? (
                  <p className='mt-4 max-w-xl text-sm text-neutral-500'>
                    A replacement guardian is pending activation at epoch{' '}
                    {pendingActivationEpoch}
                    {networkStats
                      ? ` (currently epoch ${networkStats.epoch})`
                      : ''}
                    . It will automatically become your active guardian once
                    that epoch passes — no further action needed.
                  </p>
                ) : (
                  <>
                    <p className='mt-4 max-w-xl text-sm text-neutral-500'>
                      Lost access to your authenticator? Register a replacement
                      guardian using just this wallet's signature — no code from
                      the old device required.
                    </p>
                    <button
                      onClick={openSetGuardian}
                      disabled={transactionStatus === 'pending'}
                      className='mt-3 rounded-low border border-neutral-700 px-5 py-3 text-sm font-semibold text-neutral-300 hover:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                      type='button'
                    >
                      Register a replacement guardian
                    </button>
                  </>
                ))}
            </>
          )}

          {guardianAvailable &&
            !account.isGuarded &&
            !hasActivatableGuardian && (
              <button
                className='mt-6 rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
                onClick={openSetGuardian}
                type='button'
              >
                Add a guardian to this wallet
              </button>
            )}

          {guardianAvailable &&
            !account.isGuarded &&
            hasActivatableGuardian && (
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
