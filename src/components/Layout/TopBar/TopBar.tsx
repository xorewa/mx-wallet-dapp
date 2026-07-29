import { faBell } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import { NotificationsFeedManager } from 'lib/sdkDapp/sdkDapp.utils';
import { getAccountProvider } from 'lib/sdkDapp/sdkDapp.utils';
import { RouteNamesEnum } from 'localConstants/routes/routeNames.enums';
import MultiversXLogo from '../../../assets/img/multiversx-logo.svg?react';
import { Button } from '../../Button/Button';
import { MxLink } from '../../MxLink/MxLink';
import { NetworkSwitcher } from '../../NetworkSwitcher/NetworkSwitcher';

export const TopBar = () => {
  const navigate = useNavigate();
  const provider = getAccountProvider();

  const handleLogout = async () => {
    try {
      await provider?.logout?.();
    } catch (e) {
      console.error('Logout failed', e);
    } finally {
      navigate(RouteNamesEnum.home);
    }
  };

  const handleOpenNotificationsFeed = () => {
    NotificationsFeedManager.getInstance().openNotificationsFeed();
  };

  return (
    <header className='flex h-16 shrink-0 items-center justify-between border-b border-neutral-800 bg-neutral-900 px-6'>
      <MxLink className='flex items-center' to={RouteNamesEnum.dashboard}>
        <MultiversXLogo className='h-6 w-full' />
      </MxLink>

      <div className='flex items-center gap-2'>
        <NetworkSwitcher />

        <Button
          onClick={handleOpenNotificationsFeed}
          className='inline-block rounded-low px-3 py-2 text-center hover:no-underline my-0 text-neutral-300 hover:bg-neutral-800 mx-0'
        >
          <FontAwesomeIcon icon={faBell} />
        </Button>

        <Button
          onClick={handleLogout}
          className='inline-block rounded-low px-3 py-2 text-center hover:no-underline my-0 text-neutral-300 hover:bg-neutral-800 mx-0'
        >
          Close
        </Button>
      </div>
    </header>
  );
};
