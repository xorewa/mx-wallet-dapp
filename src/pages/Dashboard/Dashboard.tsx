import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { MxLink } from 'components/MxLink';
import { useScrollToElement, useSignWithRedirect } from 'hooks';
import { refreshAccount, useGetAccountInfo } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { networkSelector } from 'redux/selectors';
import { AuthRedirectWrapper } from 'wrappers';
import {
  CanopyBalanceHero,
  CanopyPanel,
  CanopyStatRow,
  StakingCTA,
  ValidatorsCard,
  canopyPanelPillClassName
} from './components';
import { NFTs, Tokens, Transactions } from './widgets';

// "Canopy Dashboard" (canopy-dashboard-dev-spec.md §3.2 / prototype #d1):
// hero -> stat row -> Tokens+Staking -> Validators+NFTs -> Transactions,
// same order the spec requires. Register Token (previously a button in the
// retired `Account` widget) moves into the Tokens panel header, gated by
// the same real `activeNetwork.hasRegisterToken` flag as before.
export const Dashboard = () => {
  useScrollToElement();
  const { websocketEvent } = useGetAccountInfo();
  const { activeNetwork } = useSelector(networkSelector);
  useSignWithRedirect();

  useEffect(() => {
    refreshAccount();
  }, [websocketEvent]);

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col'>
        <CanopyBalanceHero />
        <CanopyStatRow />

        <div className='mb-4 grid grid-cols-1 gap-4 min-[960px]:grid-cols-[1.3fr_1fr]'>
          <CanopyPanel
            title='Tokens'
            className='flex flex-1 flex-col'
            headerAction={
              <div className='flex items-center gap-2'>
                {activeNetwork.hasRegisterToken && (
                  <MxLink
                    to={RouteNamesEnum.registerToken}
                    className={canopyPanelPillClassName}
                  >
                    Register Token
                  </MxLink>
                )}
                <MxLink
                  to={RouteNamesEnum.tokens}
                  className={canopyPanelPillClassName}
                >
                  View All
                </MxLink>
              </div>
            }
          >
            <Tokens />
          </CanopyPanel>

          <StakingCTA />
        </div>

        <div className='mb-4 grid grid-cols-1 gap-4 min-[960px]:grid-cols-2'>
          <ValidatorsCard />

          <CanopyPanel
            title='NFTs & SFTs'
            headerAction={
              <MxLink
                to={RouteNamesEnum.nfts}
                className={canopyPanelPillClassName}
              >
                View All
              </MxLink>
            }
          >
            <NFTs />
          </CanopyPanel>
        </div>

        <CanopyPanel
          title='Transactions'
          className='mb-4'
          headerAction={
            <MxLink
              to={RouteNamesEnum.transactions}
              className={canopyPanelPillClassName}
            >
              View All
            </MxLink>
          }
        >
          <Transactions />
        </CanopyPanel>
      </div>
    </AuthRedirectWrapper>
  );
};
