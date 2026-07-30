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
import { useLocation } from 'react-router-dom';
import { RouteNamesEnum } from 'localConstants/routes';
import { MxLink } from '../../MxLink/MxLink';

interface SidebarItem {
  label: string;
  to: string;
  icon: typeof faChartPie;
  matchActive?: boolean;
  badge?: string;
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
      // Transactions/Tokens/NFTs are Dashboard widgets, not standalone pages yet,
      // so they link to the Dashboard but never claim the active-nav state.
      {
        label: 'Transactions',
        to: RouteNamesEnum.dashboard,
        icon: faRightLeft,
        matchActive: false
      },
      {
        label: 'Tokens',
        to: RouteNamesEnum.dashboard,
        icon: faCoins,
        matchActive: false
      },
      {
        label: 'NFTs',
        to: RouteNamesEnum.dashboard,
        icon: faImage,
        matchActive: false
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
        icon: faSignature
      },
      { label: 'Faucet', to: RouteNamesEnum.faucet, icon: faDroplet },
      {
        label: 'Issue NFT',
        to: RouteNamesEnum.createNft,
        icon: faWandMagicSparkles
      },
      { label: 'Issue Token', to: RouteNamesEnum.issueToken, icon: faStamp }
    ]
  }
];

export const Sidebar = () => {
  const { pathname } = useLocation();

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

            return (
              <MxLink
                key={item.label}
                to={item.to}
                className={classNames(
                  'flex items-center gap-3 rounded-low px-3 py-2 text-sm',
                  isActive
                    ? 'bg-neutral-800 text-brand'
                    : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
                )}
                data-testid={`sidebar-${item.label
                  .toLowerCase()
                  .replace(/\s+/g, '-')}`}
              >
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
              </MxLink>
            );
          })}
        </div>
      ))}
    </aside>
  );
};
