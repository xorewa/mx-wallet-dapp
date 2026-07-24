
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('redux/endpoints', () => ({
  useLazyGetUserDelegationsQuery: () => [
    jest.fn(),
    {
      data: [
        { contract: 'erd1qq...contract1', activeStake: '1000000000000000000', claimableRewards: '50000000000000000', status: 'Active' },
        { contract: 'erd1qq...contract2', activeStake: '2000000000000000000', claimableRewards: '100000000000000000', status: 'Active' }
      ],
      isLoading: false
    }
  ]
}));

import { StakingOverview } from '../StakingOverview';
// Mock dependencies to break circular import chain
jest.mock('components', () => ({
  Copy: () => null,
  MxLink: ({ children }: any) => children,
  OutputContainer: ({ children }: any) => children,
  ExtensionLoginButton: () => null,
  LedgerLoginButton: () => null,
  OperaWalletLoginButton: () => null,
  WalletConnectLoginButton: () => null,
  XaliasLoginButton: () => null,
  MetaMaskLoginButton: () => null,
  PasskeyLoginButton: () => null,
  Layout: ({ children }: any) => children,
  Utilities: () => null,
  AxiosInterceptor: ({ children }: any) => children,
  AuthenticatedRoutesWrapper: ({ children }: any) => children
}));

jest.mock('lib', () => ({
  useGetAccountInfo: () => ({
    address: 'erd1testaddress123456789',
    account: { balance: '1000000000000000000', nonce: 0 },
    websocketEvent: null
  }),
  useGetNetworkConfig: () => ({
    network: {
      id: 'devnet',
      apiAddress: 'https://devnet-api.multiversx.com',
      explorerAddress: 'https://devnet-explorer.multiversx.com'
    }
  }),
  refreshAccount: jest.fn(),
  getEgldLabel: () => 'xEGLD',
  formatAmount: (value: any) => String(value),
  stringIsInteger: (v: string) => /^\d+$/.test(v),
  stringIsFloat: () => true,
  maxDecimals: (v: string) => v,
  getInterpretedTransaction: (tx: any) => tx,
  getWebviewToken: () => null
}));



describe('Staking Overview Page', () => {
  it('renders title', () => {
    render(
      <MemoryRouter>
        <StakingOverview />
      </MemoryRouter>
    );
    expect(screen.getByText('Staking')).toBeInTheDocument();
  });

  it('renders summary cards', () => {
    render(
      <MemoryRouter>
        <StakingOverview />
      </MemoryRouter>
    );
    expect(screen.getByText('Total Staked')).toBeInTheDocument();
    expect(screen.getByText('Claimable Rewards')).toBeInTheDocument();
    expect(screen.getByText('Active Delegations')).toBeInTheDocument();
  });

  it('shows correct delegation count', () => {
    render(
      <MemoryRouter>
        <StakingOverview />
      </MemoryRouter>
    );
    expect(screen.getByText('2')).toBeInTheDocument();
  });
});
