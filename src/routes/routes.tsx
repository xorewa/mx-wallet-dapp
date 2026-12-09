import { FeaturePageLayout } from 'components/Layout/FeaturePageLayout';
import { HooksPageEnum, RouteNamesEnum } from 'localConstants';
import {
  Dashboard,
  Disclaimer,
  Home,
  Unlock,
  LoginHook,
  Logout,
  LogoutHook,
  SignHook,
  SignMessage,
  SignMessageHook,
  Send,
  Receive,
  Swap,
  Buy,
  SovereignTransfer,
  RegisterToken,
  IssueNft,
  Faucet,
  Hub,
  Guardian,
  SetGuardian,
  Stake,
  LegacyDelegation,
  ValidatorDashboard,
  StakingProvider,
  TokensPage,
  NFTsPage,
  TransactionsPage
} from 'pages';
import { CreateRecoverRoutes } from '../pages/CreateRecover/routes';
import { IssueToken } from '../pages/IssueToken/IssueToken';
import { MultiSig } from '../pages/MultiSig/MultiSig';

export interface RouteType {
  authenticatedRoute?: boolean;
  // Tool routes render as a modal overlaying whatever authenticated page was
  // active (background-location routing, see App.tsx) instead of replacing it.
  isToolModal?: boolean;
  path: string;
  title: string;
  component: React.ComponentType;
  children?: RouteType[];
}

// TODO: Implement layouts enum and apply with switch case

const routesObject: Partial<Record<RouteNamesEnum | HooksPageEnum, RouteType>> =
  {
    [RouteNamesEnum.home]: {
      path: RouteNamesEnum.home,
      title: 'Home',
      component: Home,
      children: [
        {
          path: RouteNamesEnum.unlock,
          title: 'Unlock',
          component: Unlock
        },
        // Create/Recover render as a modal overlaying Home, matching the
        // reference site's mechanism (own URL, but overlays the page rather
        // than replacing it) — see Home.tsx's isCreateActive/isRecoverActive.
        ...Object.values(CreateRecoverRoutes)
      ]
    },
    [RouteNamesEnum.logout]: {
      path: RouteNamesEnum.logout,
      title: 'Logout',
      component: Logout
    },
    [RouteNamesEnum.dashboard]: {
      path: RouteNamesEnum.dashboard,
      authenticatedRoute: true,
      title: 'Dashboard',
      component: Dashboard
    },
    [RouteNamesEnum.tokens]: {
      path: RouteNamesEnum.tokens,
      authenticatedRoute: true,
      title: 'Tokens',
      component: TokensPage
    },
    [RouteNamesEnum.nfts]: {
      path: RouteNamesEnum.nfts,
      authenticatedRoute: true,
      title: 'NFTs',
      component: NFTsPage
    },
    [RouteNamesEnum.transactions]: {
      path: RouteNamesEnum.transactions,
      authenticatedRoute: true,
      title: 'Transactions',
      component: TransactionsPage
    },
    [RouteNamesEnum.disclaimer]: {
      path: RouteNamesEnum.disclaimer,
      title: 'Disclaimer',
      component: Disclaimer
    },
    [RouteNamesEnum.send]: {
      path: RouteNamesEnum.send,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Send',
      // SendForm wraps itself in FeaturePageLayout (not wrapped here like
      // every other tool modal) -- it needs the header's stepLabel/progress
      // props to reflect its own 2-step wizard state, which only exists
      // inside useSendForm's hook instance, not reachable from this static
      // route table.
      component: Send
    },
    [RouteNamesEnum.receive]: {
      path: RouteNamesEnum.receive,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Receive',
      component: () => (
        <FeaturePageLayout title='Receive'>
          <Receive />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.swap]: {
      path: RouteNamesEnum.swap,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Swap',
      component: () => (
        <FeaturePageLayout title='Swap' className='max-w-2xl'>
          <Swap />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.buy]: {
      path: RouteNamesEnum.buy,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Buy',
      component: Buy
    },
    [RouteNamesEnum.signMessage]: {
      path: RouteNamesEnum.signMessage,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Sign Message',
      component: SignMessage
    },
    [RouteNamesEnum.multisig]: {
      path: RouteNamesEnum.multisig,
      authenticatedRoute: true,
      title: 'MultiSig',
      component: MultiSig
    },
    [RouteNamesEnum.sovereignTransfer]: {
      path: RouteNamesEnum.sovereignTransfer,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Sovereign Transfer',
      component: () => (
        <FeaturePageLayout title='Sovereign Transfer'>
          <SovereignTransfer />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.issueToken]: {
      path: RouteNamesEnum.issueToken,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Issue Token',
      component: IssueToken
    },
    [RouteNamesEnum.createNft]: {
      path: RouteNamesEnum.createNft,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Issue NFT',
      component: () => (
        <FeaturePageLayout title='Issue NFT'>
          <IssueNft />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.registerToken]: {
      path: RouteNamesEnum.registerToken,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Register Token',
      component: RegisterToken
    },
    [RouteNamesEnum.faucet]: {
      path: RouteNamesEnum.faucet,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Faucet',
      component: () => (
        <FeaturePageLayout title='Faucet'>
          <Faucet />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.hub]: {
      path: RouteNamesEnum.hub,
      authenticatedRoute: true,
      title: 'Hub',
      component: Hub
    },
    [RouteNamesEnum.guardian]: {
      path: RouteNamesEnum.guardian,
      authenticatedRoute: true,
      title: 'Guardian',
      component: Guardian
    },
    [RouteNamesEnum.setGuardian]: {
      path: RouteNamesEnum.setGuardian,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Set Guardian',
      component: () => (
        <FeaturePageLayout title='Set Guardian'>
          <SetGuardian />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.stake]: {
      path: RouteNamesEnum.stake,
      authenticatedRoute: true,
      title: 'Stake',
      component: Stake
    },
    [RouteNamesEnum.legacyDelegation]: {
      path: RouteNamesEnum.legacyDelegation,
      authenticatedRoute: true,
      title: 'Legacy Delegation',
      component: LegacyDelegation
    },
    [RouteNamesEnum.validate]: {
      path: RouteNamesEnum.validate,
      authenticatedRoute: true,
      title: 'Validator Dashboard',
      component: ValidatorDashboard
    },
    [RouteNamesEnum.stakingProvider]: {
      path: RouteNamesEnum.stakingProvider,
      authenticatedRoute: true,
      isToolModal: true,
      title: 'Staking Provider',
      component: StakingProvider
    },
    [HooksPageEnum.login]: {
      path: HooksPageEnum.login,
      title: 'Login',
      component: LoginHook
    },
    [HooksPageEnum.sign]: {
      path: HooksPageEnum.sign,
      title: 'Sign',
      component: SignHook
    },
    [HooksPageEnum.signMessage]: {
      path: HooksPageEnum.signMessage,
      title: 'Sign Message',
      component: SignMessageHook
    },
    [HooksPageEnum.logout]: {
      path: HooksPageEnum.logout,
      title: 'Logout',
      component: LogoutHook
    }
  };

export const routes: RouteType[] = Object.values(routesObject);
