import { useEffect, useRef, useState } from 'react';
import {
  faArrowDown,
  faArrowUp,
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
  onClick: () => void;
}

const ActionPill = ({
  label,
  icon,
  primary,
  disabled,
  onClick
}: ActionPillProps) => (
  <button
    type='button'
    onClick={onClick}
    disabled={disabled}
    className={
      primary
        ? 'flex items-center gap-2 rounded-full border border-canopy-forest bg-canopy-forest px-4 py-2.5 text-[12.5px] font-medium text-canopy-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-off focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-forest'
        : 'flex items-center gap-2 rounded-full border border-canopy-lineStrong px-4 py-2.5 text-[12.5px] font-medium text-canopy-off transition-colors hover:border-canopy-forest hover:bg-canopy-forest/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-canopy-lineStrong disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
    }
  >
    <FontAwesomeIcon icon={icon} className='h-3 w-3' />
    {label}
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
  const navigate = useNavigate();
  const location = useLocation();

  const balanceNumber = parseFloat(
    formatAmount({
      input: account.balance,
      decimals: network.decimals ? Number(network.decimals) : 18,
      digits: 4,
      showLastNonZeroDecimal: true
    })
  );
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
      className='relative mb-[22px] overflow-hidden rounded-2xl border border-canopy-line p-[30px] pb-[26px] font-canopySans'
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

      <div className='relative z-10 mb-[26px] flex items-start justify-between'>
        <span className='font-canopyMono text-xs text-canopy-offDim'>
          Portfolio
        </span>

        <button
          type='button'
          onClick={handleGuardianClick}
          aria-live='polite'
          className={
            account.isGuarded
              ? 'flex items-center gap-1.5 rounded-full border border-canopy-forest bg-canopy-forest/10 px-3.5 py-1.5 text-[11.5px] text-canopy-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
              : hasActivatableGuardian
              ? 'flex items-center gap-1.5 rounded-full border border-canopy-gold bg-canopy-gold/10 px-3.5 py-1.5 text-[11.5px] text-canopy-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-gold focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
              : 'flex items-center gap-1.5 rounded-full border border-canopy-lineStrong px-3.5 py-1.5 text-[11.5px] text-canopy-offDim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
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
              Set Up Guardian
              <FontAwesomeIcon icon={faShield} className='h-3 w-3' />
            </>
          )}
        </button>
      </div>

      <PromoStrip />

      <div className='relative z-10 mb-[22px]'>
        <div className='mb-1.5 text-xs text-canopy-offDim'>Total balance</div>
        <div className='text-[38px] font-medium text-canopy-off'>
          {balanceNumber.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 4
          })}{' '}
          {network.egldLabel}{' '}
          <span className='text-[15px] font-normal text-canopy-offDim'>
            ≈ {formatUsd(fiatBalance)}
          </span>
        </div>
      </div>

      <div className='relative z-10 flex flex-wrap gap-2.5'>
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
          label='Swap'
          icon={faRotate}
          disabled={!activeNetwork.swapUrl}
          onClick={() => openToolModal(RouteNamesEnum.swap)}
        />
        <ActionPill
          label='Buy'
          icon={faCreditCard}
          onClick={() => openToolModal(RouteNamesEnum.buy)}
        />
        {activeNetwork.hasSovereignTransfer && (
          <ActionPill
            label='Sovereign Transfer'
            icon={faSitemap}
            onClick={() => openToolModal(RouteNamesEnum.sovereignTransfer)}
          />
        )}
      </div>
    </div>
  );
};
