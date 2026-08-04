import {
  faArrowDown,
  faArrowsRotate,
  faCircleInfo,
  faCreditCard,
  faShieldHalved
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  refreshAccount,
  useGetAccountInfo,
  useGetNetworkConfig
} from 'lib/sdkDapp';
import { formatAmount } from 'lib/sdkDappUtils';
import { RouteNamesEnum } from 'localConstants/routes';
import { useGetEconomicsQuery } from 'redux/endpoints';
import { ActivityGraph } from '../ActivityGraph';

const formatUsd = (value: number) =>
  `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

export const DashboardHero = () => {
  const { network } = useGetNetworkConfig();
  const { account } = useGetAccountInfo();
  const { data: economics } = useGetEconomicsQuery();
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

  return (
    <div className='rounded-medium bg-neutral-900 p-6'>
      <div className='flex items-center justify-end'>
        <span className='flex items-center gap-1 text-xs text-neutral-500'>
          <FontAwesomeIcon icon={faShieldHalved} className='h-3 w-3' />
          {account.isGuarded ? 'Guarded' : 'Not Guarded'}
        </span>
      </div>

      <div className='flex flex-col items-center gap-4'>
        <span className='text-4xl font-semibold text-neutral-100'>
          {formatUsd(fiatBalance)}
        </span>

        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() =>
              navigate(RouteNamesEnum.receive, {
                state: { backgroundLocation: location }
              })
            }
            className='flex items-center gap-2 rounded-low bg-neutral-800 px-4 py-2 text-sm text-neutral-200 hover:bg-neutral-700'
          >
            <FontAwesomeIcon icon={faArrowDown} className='h-3.5 w-3.5' />
            Receive
          </button>
          <button
            type='button'
            onClick={() =>
              navigate(RouteNamesEnum.buy, {
                state: { backgroundLocation: location }
              })
            }
            className='flex items-center gap-2 rounded-low bg-brand px-4 py-2 text-sm text-neutral-900 hover:opacity-90'
          >
            <FontAwesomeIcon icon={faCreditCard} className='h-3.5 w-3.5' />
            Buy {network.egldLabel}
          </button>
        </div>
      </div>

      <div className='flex items-center gap-2'>
        <button
          type='button'
          onClick={() => refreshAccount()}
          aria-label='Refresh'
          className='shrink-0 text-neutral-600 hover:text-neutral-400'
        >
          <FontAwesomeIcon icon={faArrowsRotate} className='h-3.5 w-3.5' />
        </button>
        <div className='flex-1'>
          <ActivityGraph hasBalance={balanceNumber > 0} />
        </div>
      </div>

      <div className='mt-2 grid grid-cols-1 gap-4 border-t border-neutral-800 pt-4 sm:grid-cols-3'>
        <div>
          <p className='text-xs text-neutral-500'>
            Available {network.egldLabel}
          </p>
          <p className='text-sm text-neutral-200'>
            {balanceNumber.toFixed(4)} {network.egldLabel}
          </p>
          <p className='text-xs text-neutral-500'>≈ {formatUsd(fiatBalance)}</p>
        </div>
        <div>
          <p className='text-xs text-neutral-500'>Staked {network.egldLabel}</p>
          <p className='text-sm text-neutral-200'>0 {network.egldLabel}</p>
          <p className='text-xs text-neutral-500'>≈ $0.00</p>
        </div>
        <div>
          <p className='flex items-center gap-1 text-xs text-neutral-500'>
            Other Tokens{' '}
            <FontAwesomeIcon icon={faCircleInfo} className='h-3 w-3' />
          </p>
          <p className='text-sm text-neutral-200'>Unavailable</p>
          <p className='text-xs text-neutral-500'>≈ $0.00</p>
        </div>
      </div>
    </div>
  );
};
