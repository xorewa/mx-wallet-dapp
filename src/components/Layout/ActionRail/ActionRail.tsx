import {
  faArrowDown,
  faArrowUp,
  faRotate,
  faShieldHalved,
  faSitemap
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGetAccountInfo } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { networkSelector } from 'redux/selectors';

interface ActionRailButtonProps {
  label: string;
  icon: typeof faArrowUp;
  onClick?: () => void;
  isActive?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

const ActionRailButton = ({
  label,
  icon,
  onClick,
  isActive,
  disabled,
  disabledReason
}: ActionRailButtonProps) => (
  <button
    type='button'
    onClick={onClick}
    disabled={disabled}
    title={disabled ? disabledReason ?? `${label} (coming soon)` : label}
    className={classNames(
      'flex flex-col items-center gap-1 rounded-low py-2 px-1 text-[10px]',
      disabled
        ? 'cursor-not-allowed text-neutral-600'
        : isActive
        ? 'text-brand'
        : 'text-neutral-400 hover:text-neutral-200'
    )}
  >
    <FontAwesomeIcon icon={icon} className='h-4 w-4' />
    <span className='text-center leading-tight'>{label}</span>
  </button>
);

export const ActionRail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const { activeNetwork } = useSelector(networkSelector);
  const { account } = useGetAccountInfo();

  const openToolModal = (path: string) =>
    navigate(path, { state: { backgroundLocation: location } });

  return (
    <aside className='sticky top-0 hidden max-h-screen w-sidebar-width shrink-0 self-start flex-col items-center gap-2 border-l border-neutral-800 bg-neutral-900 py-4 lg:flex'>
      <ActionRailButton
        label='Send'
        icon={faArrowUp}
        isActive={pathname === RouteNamesEnum.send}
        onClick={() => openToolModal(RouteNamesEnum.send)}
      />
      <ActionRailButton
        label='Receive'
        icon={faArrowDown}
        isActive={pathname === RouteNamesEnum.receive}
        onClick={() => openToolModal(RouteNamesEnum.receive)}
      />
      <ActionRailButton
        label='Swap'
        icon={faRotate}
        isActive={pathname === RouteNamesEnum.swap}
        disabled={!activeNetwork.swapUrl}
        disabledReason='Swap is not available on this network'
        onClick={() => openToolModal(RouteNamesEnum.swap)}
      />
      {activeNetwork.hasSovereignTransfer && (
        <ActionRailButton
          label='Sovereign Transfer'
          icon={faSitemap}
          isActive={pathname === RouteNamesEnum.sovereignTransfer}
          onClick={() => openToolModal(RouteNamesEnum.sovereignTransfer)}
        />
      )}
      <ActionRailButton
        label={account.isGuarded ? 'Guarded' : 'Not Guarded'}
        icon={faShieldHalved}
        isActive={pathname === RouteNamesEnum.guardian}
        onClick={() => navigate(RouteNamesEnum.guardian)}
      />
    </aside>
  );
};
