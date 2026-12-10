import { useEffect, useState } from 'react';
import {
  faBorderAll,
  faChartPie,
  faCoins,
  faDroplet,
  faImage,
  faLock,
  faRightLeft,
  faServer,
  faShareNodes,
  faShieldHalved,
  faSignature,
  faStamp,
  faUsers,
  faWandMagicSparkles
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGetAccountInfo, useGetNetworkConfig } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { networkSelector } from 'redux/selectors';
import { version } from '../../../../package.json';
import { MxLink } from '../../MxLink/MxLink';

interface SidebarItem {
  label: string;
  to: string;
  icon: typeof faChartPie;
  matchActive?: boolean;
  badge?: string;
  // Tools items open as a modal overlaying the current page (background-
  // location routing, see App.tsx) instead of navigating away from it.
  isToolModal?: boolean;
}

interface SidebarGroup {
  label?: string;
  items: SidebarItem[];
}

const groups: SidebarGroup[] = [
  {
    items: [
      { label: 'Dashboard', to: RouteNamesEnum.dashboard, icon: faChartPie },
      {
        label: 'Transactions',
        to: RouteNamesEnum.transactions,
        icon: faRightLeft
      },
      {
        label: 'Tokens',
        to: RouteNamesEnum.tokens,
        icon: faCoins
      },
      {
        label: 'NFTs',
        to: RouteNamesEnum.nfts,
        icon: faImage
      },
      {
        label: 'Explore',
        to: RouteNamesEnum.hub,
        icon: faBorderAll
      }
    ]
  },
  {
    label: 'Staking',
    items: [
      { label: 'Stake', to: RouteNamesEnum.stake, icon: faLock }
      // Legacy Delegation hidden from nav: it's a single specific contract
      // MultiversX deployed years before the DelegationManager system this
      // wallet's own /stake flow now uses -- it exists to let that
      // contract's original real-mainnet delegators manage old positions,
      // not as a general staking mechanism. Dharitri is a new chain with no
      // such history to grandfather in, so the page (still reachable at
      // RouteNamesEnum.legacyDelegation directly) has nothing real to show
      // here. Kept rather than deleted in case this wallet build ever also
      // targets a real MultiversX network where it would matter again.
    ]
  },
  {
    label: 'For Validators',
    items: [
      {
        label: 'Validator Dashboard',
        to: RouteNamesEnum.validate,
        icon: faServer
      },
      {
        label: 'Staking Provider',
        to: RouteNamesEnum.stakingProvider,
        icon: faShareNodes,
        isToolModal: true
      }
    ]
  },
  {
    label: 'Security',
    items: [
      { label: 'Guardian', to: RouteNamesEnum.guardian, icon: faShieldHalved }
    ]
  },
  {
    label: 'Tools',
    items: [
      {
        label: 'Sign Message',
        to: RouteNamesEnum.signMessage,
        icon: faSignature,
        isToolModal: true
      },
      {
        label: 'MultiSig',
        to: RouteNamesEnum.multisig,
        icon: faUsers
      },
      {
        label: 'New token',
        to: RouteNamesEnum.issueToken,
        icon: faStamp,
        isToolModal: true
      },
      {
        label: 'New NFT',
        to: RouteNamesEnum.createNft,
        icon: faWandMagicSparkles,
        isToolModal: true
      },
      {
        label: 'Faucet',
        to: RouteNamesEnum.faucet,
        icon: faDroplet,
        isToolModal: true
      },
      {
        label: 'Sovereign Transfer',
        to: RouteNamesEnum.sovereignTransfer,
        icon: faRightLeft,
        isToolModal: true
      }
    ]
  }
];

// "Canopy Dashboard" sidebar (canopy-dashboard-dev-spec.md §3.1 / prototype
// .d1-side): same 5 groups/items/routes as before (including Faucet, which
// isn't in the spec's Tools list -- dropping a real existing tool would be
// a feature reduction the spec explicitly says not to do), restyled to the
// canopy token set. Width stays the existing real `sidebar-nav-width`
// (240px) rather than the spec's stated 250px -- that value's own comment
// already flags it as an approximation, not a deliberate 240-vs-250 call.
// Breakpoint matches the spec's stated 960px (an arbitrary Tailwind variant,
// not the framework's default `md` at 768px, so it lines up with the same
// 960px the Dashboard's own module grids collapse at).
export const Sidebar = () => {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const { account } = useGetAccountInfo();
  const { activeNetwork } = useSelector(networkSelector);
  const {
    network: { name: networkName }
  } = useGetNetworkConfig();
  const [walletVersion, setWalletVersion] = useState<string | null>(null);

  useEffect(() => {
    const loadVersion = async () => {
      try {
        const versionModule = await import('../../../../version.json');
        setWalletVersion(versionModule.hash);
      } catch (error) {
        console.error('Failed to load version information', error);
        setWalletVersion(null);
      }
    };

    loadVersion();
  }, []);

  // Spec §6 explicitly requires a real navigation replacement below 960px,
  // not silence -- full design for that is out of scope here (flagged in
  // the plan), so this renders the same 5 top-level items (Dashboard/
  // Transactions/Tokens/NFTs/Explore) as a horizontal scroll strip. The grouped
  // items (Staking/For Validators/Security/Tools) still need their own
  // mobile treatment (e.g. a drawer) as a separate design pass.
  const topLevelItems = groups[0].items;

  return (
    <>
      <nav className='sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-canopy-line bg-canopy-bg2 px-3 py-2 font-canopySans min-[960px]:hidden'>
        {topLevelItems.map((item) => {
          const isActive = pathname === item.to;
          return (
            <MxLink
              key={item.label}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              className={classNames(
                'flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs whitespace-nowrap',
                isActive
                  ? 'bg-canopy-forestDim text-canopy-off'
                  : 'text-canopy-offDim hover:bg-canopy-bg3 hover:text-canopy-off'
              )}
            >
              <FontAwesomeIcon icon={item.icon} className='h-3 w-3' />
              {item.label}
            </MxLink>
          );
        })}
      </nav>
      <aside className='sticky top-0 hidden max-h-screen w-sidebar-nav-width shrink-0 self-start flex-col gap-4 overflow-y-auto border-r border-canopy-line bg-canopy-bg2 px-3.5 py-5 font-canopySans min-[960px]:flex'>
        {groups.map((group, groupIndex) => (
          <div
            key={group.label ?? `group-${groupIndex}`}
            className='flex shrink-0 flex-col gap-0.5'
          >
            {group.label && (
              <span className='mb-1.5 px-3 font-canopyMono text-[11px] uppercase tracking-[0.1em] text-canopy-offDim'>
                {group.label}
              </span>
            )}
            {group.items.map((item) => {
              if (item.to === RouteNamesEnum.faucet && !activeNetwork.faucet) {
                return null;
              }
              const isActive =
                item.matchActive !== false && pathname === item.to;
              // Active bg is canopy-forest at 16% opacity (not the solid
              // forestDim swatch used for hover elsewhere) plus a left
              // indicator stripe -- an inset box-shadow in the mockup;
              // border-l reads the same at this width and avoids fighting
              // the row's own rounded corners.
              const className = classNames(
                'flex w-full items-center gap-3 rounded-lg border-l-2 px-3 py-[9px] text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg2',
                isActive
                  ? 'border-brand bg-canopy-forest/[0.16] font-medium text-canopy-off'
                  : 'border-transparent font-normal text-canopy-offDim hover:bg-canopy-bg3 hover:text-canopy-off'
              );
              const dataTestId = `sidebar-${item.label
                .toLowerCase()
                .replace(/\s+/g, '-')}`;
              // Guardian gets a status dot when the account isn't guarded --
              // visible without opening the page, mirroring the hero's own
              // amber Guardian CTA. Same #e8a835 amber as that CTA, not
              // canopy-gold -- a distinct color in the mockup, not a reuse.
              const showGuardianDot =
                item.label === 'Guardian' && !account.isGuarded;
              const content = (
                <>
                  <FontAwesomeIcon
                    icon={item.icon}
                    className={classNames('h-[13px] w-4 shrink-0', {
                      'text-brand': isActive
                    })}
                  />
                  <span className='flex flex-1 items-center gap-1.5 truncate'>
                    {item.label}
                    {item.badge && (
                      <span className='ml-auto rounded-full bg-canopy-gold/[0.15] px-1.5 py-0.5 text-[9px] font-semibold uppercase leading-none text-canopy-gold'>
                        {item.badge}
                      </span>
                    )}
                    {showGuardianDot && (
                      <span className='ml-auto h-[7px] w-[7px] shrink-0 rounded-full bg-[#e8a835]' />
                    )}
                  </span>
                </>
              );

              if (item.isToolModal) {
                return (
                  <button
                    key={item.label}
                    type='button'
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() =>
                      navigate(item.to, {
                        state: { backgroundLocation: location }
                      })
                    }
                    className={className}
                    data-testid={dataTestId}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <MxLink
                  key={item.label}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={className}
                  data-testid={dataTestId}
                >
                  {content}
                </MxLink>
              );
            })}
          </div>
        ))}

        {/* Build info + Disclaimer moved into the sidebar (Section A of the
            design handoff) -- it used to be a neutral-500 bar centred under
            the whole page, which read as dead space on short pages and
            still said "Mainnet Build" on LDevnet. mt-auto pins it to the
            bottom of the sidebar's own flex column, always visible without
            competing with page content. */}
        <div className='mt-auto flex shrink-0 flex-col border-t border-canopy-line px-3 pt-3.5 font-canopyMono text-[11px] leading-[1.7] text-canopy-offDim'>
          <span>
            {networkName} build {version}
            {walletVersion && `-${walletVersion}`}
          </span>
          <a
            href='/disclaimer'
            className='w-fit text-canopy-offDim underline decoration-canopy-lineStrong decoration-1 underline-offset-[3px] hover:text-canopy-off'
          >
            Disclaimer
          </a>
        </div>
      </aside>
    </>
  );
};
