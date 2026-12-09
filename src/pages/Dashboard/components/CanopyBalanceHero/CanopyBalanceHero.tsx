import { useEffect, useRef, useState } from 'react';
import {
  faArrowDown,
  faArrowUp,
  faCircleInfo,
  faCreditCard,
  faRotate,
  faShield,
  faShieldHalved,
  faSitemap
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { useDelegatedStake } from '../../hooks';

const formatUsd = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

interface ActionPillProps {
  label: string;
  icon: typeof faArrowUp;
  primary?: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}

// rounded-[8px], not rounded-full -- these are the hero's action buttons,
// a different shape from the pill-styled Guardian CTA beside them. Easy to
// conflate since both live in the same hero; the mockup keeps them
// visually distinct on purpose (actions vs. status).
const ActionPill = ({
  label,
  icon,
  primary,
  disabled,
  title,
  onClick
}: ActionPillProps) => (
  <button
    type='button'
    data-testid={`dashboard-${label.toLowerCase()}`}
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={
      primary
        ? 'flex items-center gap-[9px] rounded-[8px] bg-brand px-5 py-[11px] text-sm font-semibold text-neutral-900 transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        : disabled
        ? 'flex items-center gap-[9px] rounded-[8px] border border-dashed border-canopy-lineStrong px-5 py-[11px] text-sm font-medium text-canopy-offDim cursor-not-allowed'
        : 'flex items-center gap-[9px] rounded-[8px] border border-canopy-lineStrong px-5 py-[11px] text-sm font-medium text-canopy-off transition-colors hover:border-canopy-forest hover:bg-canopy-forest/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
    }
  >
    <FontAwesomeIcon icon={icon} className='h-3 w-3' />
    {label}
    {disabled && (
      <span className='font-canopyMono text-[11px] text-canopy-offDim'>
        n/a here
      </span>
    )}
  </button>
);

// Real, rotating announcement strip (canopy-dashboard-dev-spec.md §4.4) --
// takes content as a prop rather than hardcoding a message, since no CMS/
// announcements data source exists anywhere in this app or its connected
// services (checked). Defaults to an empty list, in which case it renders
// nothing at all, per the spec's own explicit rule against showing an empty
// or placeholder-content box in production.
interface PromoStripProps {
  announcements?: { text: string; href?: string }[];
}

const PromoStrip = ({ announcements = [] }: PromoStripProps) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ).current;

  useEffect(() => {
    if (announcements.length <= 1 || paused || prefersReducedMotion) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % announcements.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [announcements.length, paused, prefersReducedMotion]);

  if (announcements.length === 0) {
    return null;
  }

  const active = announcements[index];

  return (
    <div
      role='group'
      aria-label='Announcements'
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className='relative z-10 mb-5 flex items-center justify-between rounded-[9px] border border-canopy-line bg-canopy-off/[0.02] px-3.5 py-2.5 text-xs text-canopy-offDim'
    >
      {active.href ? (
        <a href={active.href} className='hover:text-canopy-off'>
          {active.text} →
        </a>
      ) : (
        <span>{active.text}</span>
      )}
      {announcements.length > 1 && (
        <div className='flex gap-1.5'>
          {announcements.map((item, i) => (
            <button
              key={item.text}
              type='button'
              aria-label={`Announcement ${i + 1} of ${announcements.length}`}
              onClick={() => setIndex(i)}
              className={`h-[5px] w-[5px] rounded-full ${
                i === index ? 'bg-canopy-gold' : 'bg-canopy-lineStrong'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// "Canopy Dashboard" balance hero (canopy-dashboard-dev-spec.md §4.2-4.5 /
// prototype .d1-hero): replaces the old DashboardHero + Account widget.
// Account's QR/copy/explorer functionality is dropped here -- it's fully
// redundant with the already-real /receive tool-modal page (confirmed by
// reading src/pages/Receive/Receive.tsx, which already renders address + QR
// + copy + explorer link). Its "Register Token" button moves to the Tokens
// panel header instead of being dropped.
export const CanopyBalanceHero = () => {
  const { network } = useGetNetworkConfig();
  const { account } = useGetAccountInfo();
  const { data: economics } = useGetEconomicsQuery();
  const { activeNetwork } = useSelector(networkSelector);
  const { totalStakeEgld } = useDelegatedStake();
  const navigate = useNavigate();
  const location = useLocation();
  const [otherTokensTooltipOpen, setOtherTokensTooltipOpen] = useState(false);

  const balanceDecimals = network.decimals ? Number(network.decimals) : 18;
  const balanceNumber = parseFloat(
    formatAmount({
      input: account.balance,
      decimals: balanceDecimals,
      digits: 4,
      showLastNonZeroDecimal: false
    })
  );
  // Full precision (no digits cap) for the hover/title tooltip -- the 4
  // decimals shown inline are a display convenience, not the real balance.
  const fullPrecisionBalance = formatAmount({
    input: account.balance,
    decimals: balanceDecimals,
    showLastNonZeroDecimal: true
  });
  const price = economics?.price ?? 0;
  const fiatBalance = balanceNumber * price;

  const openToolModal = (path: string) =>
    navigate(path, { state: { backgroundLocation: location } });

  // A guardian that's been registered (still pending its 2-epoch cooldown,
  // or already past it and sitting as activeGuardianAddress awaiting the
  // separate GuardAccount transaction) is neither "not started" nor
  // "guarded" -- see Guardian.tsx's own hasActivatableGuardian for the same
  // distinction. Routing this case into the Set Guardian modal (like the
  // true not-started case) used to open a modal whose only content, thanks
  // to that page's own guard, is an error telling you to go to the Guardian
  // page instead -- a dead end. Routing straight there instead.
  const hasActivatableGuardian = Boolean(
    account.pendingGuardianAddress || account.activeGuardianAddress
  );

  const handleGuardianClick = () => {
    if (account.isGuarded || hasActivatableGuardian) {
      navigate(RouteNamesEnum.guardian);
    } else {
      openToolModal(RouteNamesEnum.setGuardian);
    }
  };

  return (
    <div
      className='relative mb-[22px] overflow-hidden rounded-[14px] border border-canopy-line font-canopySans'
      style={{
        background: 'linear-gradient(160deg, #0D1B12, #0A130E 70%)'
      }}
    >
      <svg
        viewBox='0 0 900 260'
        preserveAspectRatio='none'
        className='pointer-events-none absolute inset-0 h-full w-full opacity-40'
        aria-hidden='true'
      >
        <path
          d='M-20,40 C200,10 400,70 920,30'
          stroke='#3E7A57'
          strokeWidth='1'
          fill='none'
          opacity='0.3'
        />
        <path
          d='M-20,110 C220,80 420,140 920,100'
          stroke='#C6A227'
          strokeWidth='1'
          fill='none'
          opacity='0.18'
        />
        <path
          d='M-20,190 C220,160 420,220 920,180'
          stroke='#3E7A57'
          strokeWidth='1'
          fill='none'
          opacity='0.2'
        />
      </svg>

      <div className='relative z-10 px-[28px] pb-[22px] pt-[26px]'>
        <PromoStrip />

        {/* No "Portfolio" eyebrow here -- not in the refined mockup. The
            balance block and Guardian CTA sit side by side (items-start),
            not stacked in separate rows. */}
        <div className='flex items-start justify-between gap-8'>
          <div>
            <div className='mb-2.5 font-canopyMono text-[11px] uppercase tracking-[0.1em] text-canopy-offDim'>
              Total balance
            </div>
            <div
              className='flex items-baseline gap-2.5'
              title={`${fullPrecisionBalance} ${network.egldLabel}`}
            >
              <span className='text-[40px] font-semibold leading-none text-canopy-off'>
                {balanceNumber.toLocaleString('en-US', {
                  minimumFractionDigits: 4,
                  maximumFractionDigits: 4
                })}
              </span>
              <span className='text-lg font-medium text-canopy-offDim'>
                {network.egldLabel}
              </span>
            </div>
            <div className='mt-2 text-sm text-canopy-offDim'>
              ≈ {formatUsd(fiatBalance)}
            </div>
          </div>

          <button
            type='button'
            onClick={handleGuardianClick}
            aria-live='polite'
            className={
              account.isGuarded
                ? 'flex shrink-0 items-center gap-[9px] rounded-full border border-canopy-forest bg-canopy-forest/10 px-[15px] py-2 text-[13px] font-medium text-canopy-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
                : 'flex shrink-0 items-center gap-[9px] rounded-full border border-[#e8a835]/40 bg-[#e8a835]/10 px-[15px] py-2 text-[13px] font-medium text-[#e8a835] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a835] focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
            }
          >
            {account.isGuarded ? (
              <>
                <FontAwesomeIcon icon={faShieldHalved} className='h-3 w-3' />
                Guarded
              </>
            ) : hasActivatableGuardian ? (
              <>
                <FontAwesomeIcon icon={faShield} className='h-3 w-3' />
                Guardian Pending
              </>
            ) : (
              <>
                <FontAwesomeIcon icon={faShield} className='h-3 w-3' />
                Set up Guardian
                <span className='opacity-70'>→</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className='relative z-10 flex flex-wrap gap-2.5 px-[28px] pb-[22px]'>
        <ActionPill
          label='Send'
          icon={faArrowUp}
          primary
          onClick={() => openToolModal(RouteNamesEnum.send)}
        />
        <ActionPill
          label='Receive'
          icon={faArrowDown}
          onClick={() => openToolModal(RouteNamesEnum.receive)}
        />
        <ActionPill
          label='Buy'
          icon={faCreditCard}
          onClick={() => openToolModal(RouteNamesEnum.buy)}
        />
        <ActionPill
          label='Swap'
          icon={faRotate}
          disabled={!activeNetwork.swapGraphQlAddress}
          title={
            activeNetwork.swapGraphQlAddress
              ? undefined
              : `Swap isn't available on ${network.name} yet`
          }
          onClick={() => openToolModal(RouteNamesEnum.swap)}
        />
        {activeNetwork.hasSovereignTransfer && (
          <ActionPill
            label='Sovereign Transfer'
            icon={faSitemap}
            onClick={() => openToolModal(RouteNamesEnum.sovereignTransfer)}
          />
        )}
      </div>

      {/* Stat strip folded into the hero (Section A): three cards each
          repeating "xEGLD ≈ $0.00" became one divided strip attached to
          the balance it describes. Nothing dropped -- Available/Staked/
          Other tokens are all still real, just relocated from a separate
          CanopyStatRow. */}
      <div className='relative z-10 grid grid-cols-1 border-t border-canopy-line sm:grid-cols-3'>
        <div className='px-[28px] py-4'>
          <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
            Available
          </div>
          <div className='text-[16px] font-medium text-canopy-off'>
            {balanceNumber.toLocaleString('en-US', {
              maximumFractionDigits: 4
            })}{' '}
            <span className='text-canopy-offDim'>{network.egldLabel}</span>
          </div>
        </div>
        <div className='border-canopy-line px-[28px] py-4 sm:border-l'>
          <div className='mb-1.5 font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
            Staked
          </div>
          <div className='text-[16px] font-medium text-canopy-off'>
            {totalStakeEgld.toFixed(4)}{' '}
            <span className='text-canopy-offDim'>{network.egldLabel}</span>
          </div>
        </div>
        <div className='relative border-canopy-line px-[28px] py-4 sm:border-l'>
          <div className='mb-1.5 flex items-center gap-1.5 font-canopyMono text-[11px] uppercase tracking-[0.08em] text-canopy-offDim'>
            Other tokens
            <button
              type='button'
              aria-label='What counts as Other Tokens'
              onMouseEnter={() => setOtherTokensTooltipOpen(true)}
              onMouseLeave={() => setOtherTokensTooltipOpen(false)}
              onFocus={() => setOtherTokensTooltipOpen(true)}
              onBlur={() => setOtherTokensTooltipOpen(false)}
              className='text-canopy-offDim opacity-60 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest'
            >
              <FontAwesomeIcon icon={faCircleInfo} className='h-2.5 w-2.5' />
            </button>
            {otherTokensTooltipOpen && (
              <span
                role='tooltip'
                className='absolute left-0 top-full z-10 mt-1 w-56 rounded-[8px] border border-canopy-lineStrong bg-canopy-bg3 px-3 py-2 text-[11px] font-normal normal-case text-canopy-offDim shadow-lg'
              >
                Tokens without a live USD price feed aren&apos;t included in
                this total.
              </span>
            )}
          </div>
          <div className='text-[16px] font-medium text-canopy-offDim'>
            No price feed
          </div>
        </div>
      </div>
    </div>
  );
};
