import {
  faArrowUpRightFromSquare,
  faBorderAll,
  faPowerOff,
  faQuestion
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CopyButton, getAccountProvider, useGetAccountInfo } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes/routeNames.enums';
import { networkSelector } from 'redux/selectors';
import MultiversXLogo from '../../../assets/img/multiversx-logo.svg?react';
import { Button } from '../../Button/Button';
import { MxLink } from '../../MxLink/MxLink';
import { NetworkSwitcher } from '../../NetworkSwitcher/NetworkSwitcher';

// "Canopy Dashboard" address-chip truncation (canopy-dashboard-dev-spec.md
// §4.1): first 8 + last 8 characters, not the previous first-10/last-6.
const truncateAddress = (address: string) =>
  address ? `${address.slice(0, 8)}…${address.slice(-8)}` : '';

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

  return (
    <header className='flex h-16 shrink-0 items-center justify-between border-b border-canopy-line bg-canopy-bg px-6 font-canopySans text-canopy-off'>
      <MxLink className='flex items-center gap-2' to={RouteNamesEnum.dashboard}>
        <MultiversXLogo className='h-6 w-full' />
        <span className='hidden text-sm text-canopy-off sm:inline'>
          Wallet ({network.name})
        </span>
      </MxLink>

      <div className='flex items-center gap-2.5'>
        <NetworkSwitcher />

        {/* Help + Apps: new, honest placeholder icons per the spec's topbar
            layout (canopy-dashboard-dev-spec.md §4.1) -- no real destination
            exists yet, same pattern already used for the Unlock screen's own
            Help/Apps icons. The Notifications bell that used to sit here was
            dropped: the real MultiversX wallet has no such icon, and this
            component's own feed is structurally scoped to transactions sent
            in the current browser session only (sdk-dapp's
            NotificationsFeedManager reduces purely over the local
            in-memory session store, no API-backed history, no received-
            transfer detection) -- not the general activity feed its bell
            icon implied. */}
        <button
          type='button'
          aria-label='Help'
          className='flex h-8 w-8 items-center justify-center rounded-full border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faQuestion} className='h-3 w-3' />
        </button>

        <button
          type='button'
          aria-label='Apps'
          className='flex h-8 w-8 items-center justify-center rounded-[9px] border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faBorderAll} className='h-3 w-3' />
        </button>

        <div className='hidden items-center gap-2.5 rounded-full border border-canopy-line bg-canopy-bg2 px-3.5 py-2 font-canopyMono text-xs text-canopy-offDim md:flex'>
          <span className='h-4 w-4 shrink-0 rounded-[4px] bg-canopy-forestDim' />
          <span title={address}>{truncateAddress(address)}</span>
          <CopyButton
            text={address}
            className='text-canopy-offDim hover:text-canopy-off'
          />
          <a
            href={`${network.explorerAddress}/accounts/${address}`}
            target='_blank'
            rel='noreferrer'
            className='text-canopy-offDim hover:text-canopy-off'
          >
            <FontAwesomeIcon
              icon={faArrowUpRightFromSquare}
              className='h-3 w-3'
            />
          </a>
        </div>

        <Button
          onClick={handleLogout}
          aria-label='Log out'
          className='inline-flex h-8 w-8 items-center justify-center rounded-full border border-canopy-lineStrong text-center text-canopy-offDim hover:bg-canopy-bg2 hover:no-underline my-0 mx-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faPowerOff} className='h-3.5 w-3.5' />
        </Button>
      </div>
    </header>
  );
};
