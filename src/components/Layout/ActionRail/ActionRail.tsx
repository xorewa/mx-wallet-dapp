import {
  faArrowDown,
  faArrowUp,
  faRotate,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useLocation, useNavigate } from 'react-router-dom';
import { RouteNamesEnum } from 'localConstants/routes';

interface ActionRailButtonProps {
  label: string;
  icon: typeof faArrowUp;
  onClick?: () => void;
  isActive?: boolean;
  disabled?: boolean;
}

const ActionRailButton = ({
  label,
  icon,
  onClick,
  isActive,
  disabled
}: ActionRailButtonProps) => (
  <button
    type='button'
    onClick={onClick}
    disabled={disabled}
    title={disabled ? `${label} (coming soon)` : label}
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
  const { pathname } = useLocation();

  return (
    <aside className='hidden lg:flex w-sidebar-width shrink-0 flex-col items-center gap-2 border-l border-neutral-800 bg-neutral-900 py-4'>
      <ActionRailButton
        label='Send'
        icon={faArrowUp}
        isActive={pathname === RouteNamesEnum.send}
        onClick={() => navigate(RouteNamesEnum.send)}
      />
      <ActionRailButton label='Receive' icon={faArrowDown} disabled />
      <ActionRailButton label='Swap' icon={faRotate} disabled />
      <ActionRailButton
        label='Not Guarded'
        icon={faShieldHalved}
        isActive={pathname === RouteNamesEnum.guardian}
        onClick={() => navigate(RouteNamesEnum.guardian)}
      />
    </aside>
  );
};
