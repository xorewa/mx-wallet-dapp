import { useEffect } from 'react';
import { useScrollToElement } from 'hooks';
import { MxLink } from 'components';
import { routeNames } from 'routes';
import { refreshAccount, useGetAccountInfo } from 'lib';
import { WidgetType } from 'types/widget.types';
import { AuthRedirectWrapper } from 'wrappers';
import { Widget } from './components';
import { Account, NFTs, Tokens, Transactions } from './widgets';

const WIDGETS: WidgetType[] = [
  {
    title: 'Tokens',
    widget: Tokens,
    description: 'Tokens for the connected account',
    reference:
      'https://api.multiversx.com/#/accounts/AccountController_getAccountTokens'
  },
  {
    title: 'NFTs',
    widget: NFTs,
    description: 'NFTs for the connected account',
    reference:
      'https://api.multiversx.com/#/accounts/AccountController_getAccountNfts'
  },
  {
    title: 'Transactions',
    widget: Transactions,
    description: 'Transactions list for the connected account',
    reference:
      'https://api.multiversx.com/#/accounts/AccountController_getAccountTransactions'
  }
];

export const Dashboard = () => {
  useScrollToElement();
  const { websocketEvent } = useGetAccountInfo();

  useEffect(() => {
    refreshAccount();
  }, [websocketEvent]);

  return (
    <AuthRedirectWrapper>
      <div className='flex flex-col gap-6 max-w-3xl w-full'>
        <Account />

        {/* Quick navigation to feature pages */}
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6'>
          <MxLink
            to={routeNames.receive}
            className='flex flex-col items-center gap-1 rounded-lg bg-white p-3 shadow-sm hover:shadow-md transition'
          >
            <span className='text-xs font-medium text-gray-700'>Receive</span>
          </MxLink>
          <MxLink
            to={routeNames.transactions}
            className='flex flex-col items-center gap-1 rounded-lg bg-white p-3 shadow-sm hover:shadow-md transition'
          >
            <span className='text-xs font-medium text-gray-700'>Transactions</span>
          </MxLink>
          <MxLink
            to={routeNames.tokens}
            className='flex flex-col items-center gap-1 rounded-lg bg-white p-3 shadow-sm hover:shadow-md transition'
          >
            <span className='text-xs font-medium text-gray-700'>Tokens</span>
          </MxLink>
          <MxLink
            to={routeNames.swap}
            className='flex flex-col items-center gap-1 rounded-lg bg-white p-3 shadow-sm hover:shadow-md transition'
          >
            <span className='text-xs font-medium text-gray-700'>Swap</span>
          </MxLink>
          <MxLink
            to={routeNames.stake}
            className='flex flex-col items-center gap-1 rounded-lg bg-white p-3 shadow-sm hover:shadow-md transition'
          >
            <span className='text-xs font-medium text-gray-700'>Stake</span>
          </MxLink>
          <MxLink
            to={routeNames.guardian}
            className='flex flex-col items-center gap-1 rounded-lg bg-white p-3 shadow-sm hover:shadow-md transition'
          >
            <span className='text-xs font-medium text-gray-700'>Guardian</span>
          </MxLink>
        </div>

        {WIDGETS.map((element) => (
          <Widget key={element.title} {...element} />
        ))}
      </div>
    </AuthRedirectWrapper>
  );
};
