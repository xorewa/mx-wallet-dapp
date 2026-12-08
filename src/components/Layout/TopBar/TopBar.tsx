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
import { DataTestIdsEnum } from 'localConstants/dataTestIds.enum';
import { RouteNamesEnum } from 'localConstants/routes/routeNames.enums';
import { networkSelector } from 'redux/selectors';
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
    <header className='flex h-[60px] shrink-0 items-center justify-between border-b border-canopy-line bg-canopy-bg px-6 font-canopySans text-canopy-off'>
      <div className='flex items-center gap-5'>
        {/* Text wordmark, not the MultiversX SVG -- that asset is a
            #171717 wordmark, invisible on canopy-bg. The app already ships
            a real "Dharitri·Wallet" text wordmark on Unlock and Home; this
            reuses the exact same pattern instead of patching the asset. */}
        <MxLink
          className='flex items-center gap-1.5 text-[15px] font-semibold tracking-[0.01em]'
          to={RouteNamesEnum.dashboard}
        >
          Dharitri<span className='text-canopy-gold'>·</span>Wallet
        </MxLink>
        <NetworkSwitcher />
      </div>

      <div className='flex items-center gap-2.5'>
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
          className='flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faQuestion} className='h-3 w-3' />
        </button>

        <button
          type='button'
          aria-label='Apps'
          className='flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-canopy-lineStrong text-canopy-offDim transition-colors hover:bg-canopy-bg2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faBorderAll} className='h-3 w-3' />
        </button>

        <div className='hidden items-center gap-2.5 rounded-full border border-canopy-line bg-canopy-bg2 py-1.5 pl-3.5 pr-2 font-canopyMono text-xs text-canopy-off md:flex'>
          <span data-testid={DataTestIdsEnum.userAddress} title={address}>
            {truncateAddress(address)}
          </span>
          <span className='flex items-center gap-0.5'>
            <CopyButton
              text={address}
              className='flex h-6 w-6 items-center justify-center rounded-full text-canopy-offDim hover:text-canopy-off'
            />
            <a
              href={`${network.explorerAddress}/accounts/${address}`}
              target='_blank'
              rel='noreferrer'
              className='flex h-6 w-6 items-center justify-center rounded-full text-canopy-offDim hover:text-canopy-off'
            >
              <FontAwesomeIcon
                icon={faArrowUpRightFromSquare}
                className='h-[11px] w-[11px]'
              />
            </a>
          </span>
        </div>

        <Button
          onClick={handleLogout}
          aria-label='Log out'
          className='inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-canopy-lineStrong text-center text-canopy-offDim hover:bg-canopy-bg2 hover:no-underline my-0 mx-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canopy-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canopy-bg'
        >
          <FontAwesomeIcon icon={faPowerOff} className='h-3 w-3' />
        </Button>
      </div>
    </header>
  );
};
