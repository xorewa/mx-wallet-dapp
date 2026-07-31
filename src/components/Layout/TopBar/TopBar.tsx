import {
  faArrowUpRightFromSquare,
  faBell,
  faPowerOff,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  CopyButton,
  getAccountProvider,
  NotificationsFeedManager,
  useGetAccountInfo
} from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes/routeNames.enums';
import { networkSelector } from 'redux/selectors';
import MultiversXLogo from '../../../assets/img/multiversx-logo.svg?react';
import { Button } from '../../Button/Button';
import { MxLink } from '../../MxLink/MxLink';
import { NetworkSwitcher } from '../../NetworkSwitcher/NetworkSwitcher';

const truncateAddress = (address: string) =>
  address ? `${address.slice(0, 10)}...${address.slice(-6)}` : '';

export const TopBar = () => {
  const navigate = useNavigate();
  const provider = getAccountProvider();
  const { address } = useGetAccountInfo();
  // Reads from our own redux network state (the same source NetworkSwitcher
  // writes to on switch) rather than sdk-dapp's useGetNetworkConfig(), which
  // previously left this label showing the old network name after a switch
  // even though the dropdown itself had already updated correctly.
  const { activeNetwork: network } = useSelector(networkSelector);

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
      <MxLink className='flex items-center gap-2' to={RouteNamesEnum.dashboard}>
        <MultiversXLogo className='h-6 w-full' />
        <span className='hidden text-sm text-neutral-200 sm:inline'>
          Wallet ({network.name})
        </span>
      </MxLink>

      <div className='flex items-center gap-2'>
        <NetworkSwitcher />

        <Button
          onClick={handleOpenNotificationsFeed}
          className='inline-block rounded-low px-3 py-2 text-center hover:no-underline my-0 text-neutral-300 hover:bg-neutral-800 mx-0'
        >
          <FontAwesomeIcon icon={faBell} />
        </Button>

        <div className='hidden items-center gap-2 rounded-low bg-neutral-800 px-3 py-2 text-xs text-neutral-300 md:flex'>
          <FontAwesomeIcon
            icon={faShieldHalved}
            className='h-3 w-3 text-neutral-500'
          />
          <span title={address}>{truncateAddress(address)}</span>
          <CopyButton
            text={address}
            className='text-neutral-500 hover:text-neutral-200'
          />
          <a
            href={`${network.explorerAddress}/accounts/${address}`}
            target='_blank'
            rel='noreferrer'
            className='text-neutral-500 hover:text-neutral-200'
          >
            <FontAwesomeIcon
              icon={faArrowUpRightFromSquare}
              className='h-3 w-3'
            />
          </a>
        </div>

        <Button
          onClick={handleLogout}
          aria-label='Close'
          className='inline-flex items-center justify-center rounded-low px-3 py-2 text-center hover:no-underline my-0 text-neutral-300 hover:bg-neutral-800 mx-0'
        >
          <FontAwesomeIcon icon={faPowerOff} className='h-4 w-4' />
        </Button>
      </div>
    </header>
  );
};
