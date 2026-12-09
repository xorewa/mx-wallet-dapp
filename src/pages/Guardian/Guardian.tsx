import { useState } from 'react';
import {
  faCircleXmark,
  faHourglassHalf,
  faShield,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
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

const truncateAddress = (address: string) =>
  `${address.slice(0, 8)}…${address.slice(-4)}`;

const numberedStepClassName = 'flex gap-3';
const numberedStepBadgeClassName =
  'flex h-6 w-6 flex-none items-center justify-center rounded-full bg-canopy-bg3 text-xs font-medium text-canopy-offDim';
const primaryButtonClassName =
  'w-full rounded-[8px] border-0 bg-brand py-[11px] text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';
const outlinedButtonClassName =
  'w-full rounded-[8px] border border-canopy-lineStrong bg-transparent py-[11px] text-sm font-medium text-canopy-off transition-colors hover:bg-canopy-bg3 disabled:cursor-not-allowed disabled:opacity-50';
const cardClassName =
  'rounded-[14px] border border-canopy-line bg-canopy-bg2 p-5';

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

  const [changeReview, setChangeReview] = useState<{
    address: string;
    serviceId: string;
    action: 'confirm' | 'cancel';
  }>();
  const [changeError, setChangeError] = useState('');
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

  const openSetGuardian = (delayed = true) =>
    navigate(RouteNamesEnum.setGuardian, {
      state: { backgroundLocation: location, delayed }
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

  // Section G: status leads, and is one of four real states -- the mockup's
  // own 3 named banners (Not protected / Ready to activate / Protected) plus
  // a 4th the mockup's annotation explicitly requires keeping: Protected
  // WITH a replacement already pending (isGuarded && hasPendingGuardian).
  // Not a fabricated state -- SetGuardian.tsx's replace-while-guarded flow
  // produces exactly this combination.
  const reviewPendingChange = (action: 'confirm' | 'cancel') => {
    const guardian =
      action === 'confirm'
        ? account.pendingGuardianAddress
        : account.activeGuardianAddress;
    const serviceId =
      action === 'confirm'
        ? account.pendingGuardianServiceUid
        : account.activeGuardianServiceUid;
    if (
      !guardian ||
      !serviceId ||
      !account.isGuarded ||
      !account.pendingGuardianAddress
    ) {
      setChangeError(
        'Current guardian details are unavailable. Refresh your account before continuing.'
      );
      return;
    }
    setChangeError('');
    setChangeReview({ address: guardian, serviceId, action });
  };
  const confirmPendingChange = async () => {
    if (!changeReview || transactionStatus === 'pending') return;
    const guardian =
      changeReview.action === 'confirm'
        ? account.pendingGuardianAddress
        : account.activeGuardianAddress;
    const serviceId =
      changeReview.action === 'confirm'
        ? account.pendingGuardianServiceUid
        : account.activeGuardianServiceUid;
    if (
      !account.isGuarded ||
      !account.pendingGuardianAddress ||
      guardian !== changeReview.address ||
      serviceId !== changeReview.serviceId
    ) {
      setChangeReview(undefined);
      setChangeError('Guardian details have changed. Review again.');
      return;
    }
    try {
      const factory = new AccountTransactionsFactory({
        config: new TransactionsFactoryConfig({ chainID: chainId })
      });
      const transaction = await factory.createTransactionForSettingGuardian(
        new Address(address),
        { guardianAddress: new Address(guardian), serviceID: serviceId }
      );
      // Normal SDK signing always requests the currently active guardian.
      const session = await sendTransactions([transaction]);
      if (session) setChangeReview(undefined);
      else setChangeError('Guardian change was not submitted.');
    } catch {
      setChangeError('Could not prepare the guardian change.');
    }
  };
  const isProtectedWithPendingReplacement =
    account.isGuarded && hasPendingGuardian;

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full max-w-[600px] flex-col font-canopySans text-canopy-off'>
        <h1 className='mb-1.5 text-[28px] font-semibold text-canopy-off'>
          Guardian
        </h1>
        <p className='mb-5 text-sm leading-[1.6] text-canopy-offDim'>
          {account.isGuarded
            ? 'Every transaction from this account needs a code from your authenticator app.'
            : hasActivatableGuardian
            ? 'A guardian co-signs every transaction with a code from your authenticator app.'
            : 'A guardian co-signs every transaction with a code from your authenticator app. Someone who steals your keystore still can’t move your funds.'}
        </p>

        {!guardianAvailable && !hasActivatableGuardian && !account.isGuarded ? (
          <div className={cardClassName}>
            <p className='text-sm text-canopy-offDim'>
              Guardian isn&apos;t available on this network yet.
            </p>
          </div>
        ) : (
          <>
            {account.isGuarded ? (
              <div className='flex items-center gap-3 rounded-[14px] border border-canopy-forestDim bg-canopy-forest/[0.12] px-[18px] py-4'>
                <FontAwesomeIcon
                  icon={faShieldHalved}
                  className='h-4 w-4 shrink-0 text-success-400'
                />
                <div className='flex-1'>
                  <div className='text-sm font-medium text-canopy-off'>
                    Protected
                  </div>
                  <div className='font-canopyMono text-xs text-canopy-offDim'>
                    {truncateAddress(account.activeGuardianAddress ?? '')}
                    {account.activeGuardianActivationEpoch !== undefined &&
                      ` · since epoch ${account.activeGuardianActivationEpoch}`}
                  </div>
                </div>
              </div>
            ) : hasActivatableGuardian ? (
              <div className='flex items-center gap-3 rounded-[14px] border border-[#e8a835]/30 bg-[#1A150A] px-[18px] py-4'>
                <FontAwesomeIcon
                  icon={faHourglassHalf}
                  className='h-4 w-4 shrink-0 text-[#e8a835]'
                />
                <div className='flex-1'>
                  <div className='text-sm font-medium text-canopy-off'>
                    {canActivate ? 'Ready to activate' : 'Pending activation'}
                  </div>
                  <div className='text-[13px] text-canopy-offDim'>
                    {canActivate
                      ? 'Cooldown passed. One transaction left.'
                      : `Activates at epoch ${pendingActivationEpoch}${
                          networkStats
                            ? ` (currently epoch ${networkStats.epoch})`
                            : ''
                        }.`}
                  </div>
                </div>
              </div>
            ) : (
              <div className='flex items-center gap-3 rounded-[14px] border border-[#e8a835]/30 bg-[#1A150A] px-[18px] py-4'>
                <FontAwesomeIcon
                  icon={faShield}
                  className='h-4 w-4 shrink-0 text-[#e8a835]'
                />
                <div className='flex-1'>
                  <div className='text-sm font-medium text-canopy-off'>
                    Not protected
                  </div>
                  <div className='text-[13px] text-canopy-offDim'>
                    This account can be emptied with the keystore file alone.
                  </div>
                </div>
              </div>
            )}

            {!account.isGuarded &&
              !hasActivatableGuardian &&
              guardianAvailable && (
                <div className={`mt-4 flex flex-col gap-3 ${cardClassName}`}>
                  <div className={numberedStepClassName}>
                    <span className={numberedStepBadgeClassName}>1</span>
                    <span className='text-[13.5px] leading-[1.5] text-canopy-off'>
                      Scan a QR code into any authenticator app
                    </span>
                  </div>
                  <div className={numberedStepClassName}>
                    <span className={numberedStepBadgeClassName}>2</span>
                    <span className='text-[13.5px] leading-[1.5] text-canopy-off'>
                      Confirm one code to prove it works
                    </span>
                  </div>
                  <div className={numberedStepClassName}>
                    <span className={numberedStepBadgeClassName}>3</span>
                    <span className='text-[13.5px] leading-[1.5] text-canopy-off'>
                      Sign one transaction, then wait out a cooldown before it
                      activates
                    </span>
                  </div>
                  <button
                    className={`${primaryButtonClassName} mt-1`}
                    onClick={() => openSetGuardian()}
                    type='button'
                  >
                    Add a guardian
                  </button>
                </div>
              )}

            {!account.isGuarded && hasActivatableGuardian && (
              <div className={`mt-4 ${cardClassName}`}>
                <p className='mb-4 text-[13.5px] leading-[1.6] text-canopy-offDim'>
                  Your guardian is registered but not yet enforcing. Until you
                  activate it, transactions still sign with your key alone.
                </p>
                <button
                  onClick={handleActivate}
                  disabled={!canActivate || transactionStatus === 'pending'}
                  className={primaryButtonClassName}
                  type='button'
                >
                  {transactionStatus === 'pending'
                    ? 'Activating…'
                    : 'Activate guardian'}
                </button>
              </div>
            )}

            {account.isGuarded && (
              <>
                {/* Recovery path for a lost/inaccessible authenticator
                    device: registering a replacement guardian only needs
                    this account's own signature (verified against
                    mx-chain-go -- SetGuardian is protocol-exempt from the
                    current guardian's co-signature even while already
                    guarded), unlike Remove below, which genuinely needs the
                    very device that may be lost. */}
                <div className={`mt-4 ${cardClassName}`}>
                  {isProtectedWithPendingReplacement ? (
                    <div className='space-y-3'>
                      <p className='text-[13.5px] leading-[1.6] text-canopy-offDim'>
                        A replacement guardian is pending activation at epoch{' '}
                        {pendingActivationEpoch}
                        {networkStats
                          ? ` (currently epoch ${networkStats.epoch})`
                          : ''}
                        . It will automatically become your active guardian once
                        that epoch passes — no further action needed.
                      </p>
                      <p className='break-all text-xs text-canopy-offDim'>
                        Pending guardian: {account.pendingGuardianAddress}
                      </p>
                      <p>
                        If you recognize this request and have your current
                        authenticator, you can approve it immediately.
                        Otherwise, cancel it with your current guardian.
                      </p>
                      <button
                        type='button'
                        className={outlinedButtonClassName}
                        disabled={transactionStatus === 'pending'}
                        onClick={() => reviewPendingChange('confirm')}
                      >
                        Confirm Change
                      </button>
                      <button
                        type='button'
                        className={outlinedButtonClassName}
                        disabled={transactionStatus === 'pending'}
                        onClick={() => reviewPendingChange('cancel')}
                      >
                        Cancel Change
                      </button>
                      {changeReview && (
                        <div className='rounded-lg border border-canopy-line p-3 space-y-2'>
                          <h3>
                            {changeReview.action === 'confirm'
                              ? 'Confirm replacement guardian'
                              : 'Keep current guardian'}
                          </h3>
                          <p className='break-all'>{changeReview.address}</p>
                          <p>
                            Current authenticator approval is required; this
                            change is immediate.
                          </p>
                          <button
                            type='button'
                            className={primaryButtonClassName}
                            disabled={transactionStatus === 'pending'}
                            onClick={() => void confirmPendingChange()}
                          >
                            Review and sign guardian change
                          </button>
                          <button
                            type='button'
                            className={outlinedButtonClassName}
                            onClick={() => setChangeReview(undefined)}
                          >
                            Back
                          </button>
                        </div>
                      )}
                      {changeError && <p role='alert'>{changeError}</p>}
                    </div>
                  ) : (
                    <>
                      <p className='mb-1.5 text-sm font-medium text-canopy-off'>
                        Lost your authenticator?
                      </p>
                      <p className='mb-3.5 text-[13px] leading-[1.6] text-canopy-offDim'>
                        Register a replacement with this wallet&apos;s signature
                        alone — no code from the old device. It becomes active
                        after the same cooldown.
                      </p>
                      <button
                        onClick={() => openSetGuardian()}
                        disabled={transactionStatus === 'pending'}
                        className={outlinedButtonClassName}
                        type='button'
                      >
                        Replace guardian
                      </button>
                      {guardianAvailable && (
                        <button
                          type='button'
                          className={outlinedButtonClassName + ' mt-2'}
                          disabled={transactionStatus === 'pending'}
                          onClick={() => openSetGuardian(false)}
                        >
                          Change guardian immediately
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* Destructive, separated, colour-coded -- Section G's
                    correction of bug #14c: the paragraph used to claim this
                    "works even if the guardian service itself is
                    unreachable", which contradicts what the transaction
                    below actually does. Unlike SetGuardian, UnGuardAccount
                    is NOT exempt from guardian co-signing at the protocol
                    level (verified against mx-chain-go's
                    VerifyGuardian/IsSetGuardianCall) -- removal genuinely
                    needs the current authenticator to be reachable.
                    Replacement above is the real lost-device path; this is
                    not. */}
                <div className='mt-3 rounded-[14px] border border-danger-600/25 p-5'>
                  <p className='mb-1.5 flex items-center gap-2 text-sm font-medium text-canopy-off'>
                    <FontAwesomeIcon
                      icon={faCircleXmark}
                      className='h-3.5 w-3.5 text-danger-400'
                    />
                    Remove protection
                  </p>
                  <p className='mb-3.5 text-[13px] leading-[1.6] text-canopy-offDim'>
                    Needs a code from your current authenticator. Protection is
                    removed when the guarded transaction succeeds; no cooldown.
                    If the device is gone, replace it above instead.
                    {!guardianAvailable &&
                      ' Guardian setup is not available on this network, but removal still is -- it uses your existing guardian, not our service.'}
                  </p>
                  <button
                    onClick={handleRemove}
                    disabled={transactionStatus === 'pending'}
                    className='w-full rounded-[8px] border border-danger-600/40 bg-transparent py-[11px] text-sm font-medium text-danger-400 transition-colors hover:bg-danger-950 disabled:cursor-not-allowed disabled:opacity-50'
                    type='button'
                  >
                    {transactionStatus === 'pending'
                      ? 'Removing…'
                      : 'Remove guardian'}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AuthRedirectWrapper>
  );
};
