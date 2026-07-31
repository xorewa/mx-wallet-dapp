import { useEffect } from 'react';
import { useScrollToElement, useSignWithRedirect } from 'hooks';
import { refreshAccount, useGetAccountInfo } from 'lib/sdkDapp';
import { AuthRedirectWrapper } from 'wrappers';
import {
  DashboardHero,
  StakingCTA,
  ValidatorsCard,
  Widget
} from './components';
import { Account, NFTs, Tokens, Transactions } from './widgets';

export const Dashboard = () => {
  useScrollToElement();
  const { websocketEvent } = useGetAccountInfo();
  useSignWithRedirect();

  useEffect(() => {
    refreshAccount();
  }, [websocketEvent]);

  return (
    <AuthRedirectWrapper>
      <div className='flex flex-col gap-6 w-full'>
        <DashboardHero />

        <Account />

        <div className='flex flex-col gap-6 lg:flex-row'>
          <div className='flex-1'>
            <Widget
              title='Tokens'
              widget={Tokens}
              description='Tokens for the connected account'
              reference='https://api.multiversx.com/#/accounts/AccountController_getAccountTokens'
            />
          </div>
          <div className='flex-1'>
            <StakingCTA />
          </div>
        </div>

        <ValidatorsCard />

        <Widget
          title='NFTs & SFTs'
          widget={NFTs}
          description='NFTs and SFTs for the connected account'
          reference='https://api.multiversx.com/#/accounts/AccountController_getAccountNfts'
        />

        <Widget
          title='Transactions'
          widget={Transactions}
          description='Transactions list for the connected account'
          reference='https://api.multiversx.com/#/accounts/AccountController_getAccountTransactions'
        />
      </div>
    </AuthRedirectWrapper>
  );
};
