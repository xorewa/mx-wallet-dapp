
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('redux/endpoints', () => ({
  useLazyGetStakingProvidersQuery: () => [
    jest.fn(),
    {
      data: [
        { provider: 'erd1qqqqqqqqqqqqqpgqp1provider001', apr: 0.095, fee: 0.1, delegationCap: '1000000000000000000000', numUsers: 500 },
        { provider: 'erd1qqqqqqqqqqqqqpgqp2provider002', apr: 0.082, fee: 0.15, delegationCap: '500000000000000000000', numUsers: 200 }
      ],
      isLoading: false
    }
  ]
}));

const renderWithRouter = (component: React.ReactNode) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

import { Stake } from '../Stake';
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



describe('Stake Page', () => {
  it('renders page title', () => {
    renderWithRouter(<Stake />);
    expect(screen.getByText(/stake — choose provider/i)).toBeInTheDocument();
  });

  it('renders table headers', () => {
    renderWithRouter(<Stake />);
    expect(screen.getByText('Provider')).toBeInTheDocument();
    expect(screen.getByText('APR')).toBeInTheDocument();
    expect(screen.getByText('Fee')).toBeInTheDocument();
    expect(screen.getByText('Delegation Cap')).toBeInTheDocument();
  });

  it('renders provider data', () => {
    renderWithRouter(<Stake />);
    expect(screen.getByText(/9\.50%/)).toBeInTheDocument();
    expect(screen.getByText(/8\.20%/)).toBeInTheDocument();
  });

  it('renders delegate links', () => {
    renderWithRouter(<Stake />);
    const links = screen.getAllByText('Delegate');
    expect(links.length).toBeGreaterThanOrEqual(2);
  });

  it('renders description text', () => {
    renderWithRouter(<Stake />);
    expect(screen.getByText(/select a staking provider/i)).toBeInTheDocument();
  });
});
