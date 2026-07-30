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
  SovereignTransfer,
  RegisterToken,
  IssueNft,
  Faucet,
  Hub,
  Guardian,
  Stake,
  LegacyDelegation,
  ValidatorDashboard,
  StakingProvider
} from 'pages';
import { CreateRecoverRoutes } from '../pages/CreateRecover/routes';
import { IssueCollection } from '../pages/IssueCollection/IssueCollection';
import { IssueToken } from '../pages/IssueToken/IssueToken';

export interface RouteType {
  authenticatedRoute?: boolean;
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
    [RouteNamesEnum.disclaimer]: {
      path: RouteNamesEnum.disclaimer,
      title: 'Disclaimer',
      component: Disclaimer
    },
    [RouteNamesEnum.send]: {
      path: RouteNamesEnum.send,
      authenticatedRoute: true,
      title: 'Send',
      component: () => (
        <FeaturePageLayout title='Send'>
          <Send />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.signMessage]: {
      path: RouteNamesEnum.signMessage,
      authenticatedRoute: true,
      title: 'Sign Message',
      component: SignMessage
    },
    [RouteNamesEnum.sovereignTransfer]: {
      path: RouteNamesEnum.sovereignTransfer,
      authenticatedRoute: true,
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
      title: 'Issue Token',
      component: () => (
        <FeaturePageLayout title='Issue Token'>
          <IssueToken />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.issueCollection]: {
      path: RouteNamesEnum.issueCollection,
      authenticatedRoute: true,
      title: 'Issue Collection',
      component: () => (
        <FeaturePageLayout title='Issue Collection'>
          <IssueCollection />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.createNft]: {
      path: RouteNamesEnum.createNft,
      authenticatedRoute: true,
      title: 'Create NFT',
      component: () => (
        <FeaturePageLayout title='Create NFT'>
          <IssueNft />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.registerToken]: {
      path: RouteNamesEnum.registerToken,
      authenticatedRoute: true,
      title: 'Register Token',
      component: () => (
        <FeaturePageLayout title='Register Sovereign Token'>
          <RegisterToken />
        </FeaturePageLayout>
      )
    },
    [RouteNamesEnum.faucet]: {
      path: RouteNamesEnum.faucet,
      authenticatedRoute: true,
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
