import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { MxLink } from 'components/MxLink';
import { useScrollToElement, useSignWithRedirect } from 'hooks';
import { refreshAccount, useGetAccountInfo } from 'lib/sdkDapp';
import { RouteNamesEnum } from 'localConstants/routes';
import { useLazyGetTokensQuery } from 'redux/endpoints';
import { networkSelector } from 'redux/selectors';
import { AuthRedirectWrapper } from 'wrappers';
import {
  CanopyBalanceHero,
  CanopyPanel,
  StakingCTA,
  ValidatorsCard,
  canopyPanelLinkClassName,
  canopyPanelSecondaryLinkClassName
} from './components';
import { NFTs, Tokens, Transactions } from './widgets';

// "Canopy Dashboard" (canopy-dashboard-dev-spec.md §3.2 / prototype #d1):
// hero (now including the stat strip) -> [Tokens | Staking+Validators
// stacked] -> Recent activity -> NFTs & SFTs, matching the refined mockup's
// actual layout -- Validators moved out of a Validators+NFTs row and under
// Staking in the narrower column; NFTs became its own full-width row.
// Register Token (previously a button in the retired `Account` widget)
// moves into the Tokens panel header, gated by the same real
// `activeNetwork.hasRegisterToken` flag as before.
export const Dashboard = () => {
  useScrollToElement();
  const { websocketEvent, address } = useGetAccountInfo();
  const { activeNetwork } = useSelector(networkSelector);
  const [fetchTokens, { data: tokens }] = useLazyGetTokensQuery();
  useSignWithRedirect();

  useEffect(() => {
    refreshAccount();
  }, [websocketEvent]);

  useEffect(() => {
    fetchTokens(address);
  }, [address, websocketEvent, activeNetwork]);

  return (
    <AuthRedirectWrapper>
      <div className='flex w-full flex-col gap-5'>
        <CanopyBalanceHero />

        <div className='grid grid-cols-1 gap-5 min-[960px]:grid-cols-[1.35fr_1fr]'>
          <CanopyPanel
            title='Tokens'
            count={tokens?.length}
            className='flex flex-1 flex-col'
            headerAction={
              <>
                {activeNetwork.hasRegisterToken && (
                  <MxLink
                    to={RouteNamesEnum.registerToken}
                    data-testid='registerTokenBtn'
                    className={canopyPanelSecondaryLinkClassName}
                  >
                    Register
                  </MxLink>
                )}
                <MxLink
                  to={RouteNamesEnum.tokens}
                  className={canopyPanelLinkClassName}
                >
                  View all →
                </MxLink>
              </>
            }
          >
            <Tokens />
          </CanopyPanel>

          <div className='flex flex-col gap-5'>
            <StakingCTA />
            <ValidatorsCard />
          </div>
        </div>

        <CanopyPanel
          title='Recent activity'
          headerAction={
            <MxLink
              to={RouteNamesEnum.transactions}
              className={canopyPanelLinkClassName}
            >
              View all →
            </MxLink>
          }
        >
          <Transactions />
        </CanopyPanel>

        <CanopyPanel
          title='NFTs & SFTs'
          headerAction={
            <MxLink
              to={RouteNamesEnum.nfts}
              className={canopyPanelLinkClassName}
            >
              View all →
            </MxLink>
          }
        >
          <NFTs />
        </CanopyPanel>
      </div>
    </AuthRedirectWrapper>
  );
};
