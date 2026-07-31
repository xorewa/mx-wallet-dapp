import {
  faBorderAll,
  faChartPie,
  faCoins,
  faDroplet,
  faImage,
  faLandmark,
  faLock,
  faRightLeft,
  faServer,
  faShareNodes,
  faShieldHalved,
  faSignature,
  faStamp,
  faWandMagicSparkles
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useLocation, useNavigate } from 'react-router-dom';
import { RouteNamesEnum } from 'localConstants/routes';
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
        label: 'Hub',
        to: RouteNamesEnum.hub,
        icon: faBorderAll,
        badge: 'Beta'
      },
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
    label: 'Staking',
    items: [
      { label: 'Stake', to: RouteNamesEnum.stake, icon: faLock },
      {
        label: 'Legacy Delegation',
        to: RouteNamesEnum.legacyDelegation,
        icon: faLandmark
      }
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
        icon: faShareNodes
      }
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
        label: 'Faucet',
        to: RouteNamesEnum.faucet,
        icon: faDroplet,
        isToolModal: true
      },
      {
        label: 'Issue NFT',
        to: RouteNamesEnum.createNft,
        icon: faWandMagicSparkles,
        isToolModal: true
      },
      {
        label: 'Issue Token',
        to: RouteNamesEnum.issueToken,
        icon: faStamp,
        isToolModal: true
      }
    ]
  }
];

export const Sidebar = () => {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();

  return (
    <aside className='sticky top-0 hidden max-h-screen w-sidebar-nav-width shrink-0 self-start flex-col gap-5 overflow-y-auto bg-neutral-900 py-4 px-3 md:flex'>
      {groups.map((group, groupIndex) => (
        <div
          key={group.label ?? `group-${groupIndex}`}
          className='flex flex-col gap-0.5'
        >
          {group.label && (
            <span className='px-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-500'>
              {group.label}
            </span>
          )}
          {group.items.map((item) => {
            const isActive = item.matchActive !== false && pathname === item.to;
            const className = classNames(
              'flex w-full items-center gap-3 rounded-low px-3 py-2 text-sm',
              isActive
                ? 'bg-neutral-800 text-brand'
                : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
            );
            const dataTestId = `sidebar-${item.label
              .toLowerCase()
              .replace(/\s+/g, '-')}`;
            const content = (
              <>
                <FontAwesomeIcon
                  icon={item.icon}
                  className='h-4 w-4 shrink-0'
                />
                <span className='flex items-center gap-1.5 truncate'>
                  {item.label}
                  {item.badge && (
                    <span className='rounded-full bg-brand-tinted px-1.5 py-0.5 text-[9px] font-semibold uppercase leading-none text-brand'>
                      {item.badge}
                    </span>
                  )}
                </span>
              </>
            );

            if (item.isToolModal) {
              return (
                <button
                  key={item.label}
                  type='button'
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
                className={className}
                data-testid={dataTestId}
              >
                {content}
              </MxLink>
            );
          })}
        </div>
      ))}
    </aside>
  );
};
