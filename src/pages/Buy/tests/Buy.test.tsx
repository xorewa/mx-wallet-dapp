
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Buy } from '../Buy';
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



const renderWithRouter = (component: React.ReactNode) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe('Buy Page', () => {
  it('renders page title', () => {
    renderWithRouter(<Buy />);
    expect(screen.getByText('Buy xEGLD')).toBeInTheDocument();
  });

  it('renders provider cards', () => {
    renderWithRouter(<Buy />);
    expect(screen.getByText('MoonPay')).toBeInTheDocument();
    expect(screen.getByText('Simplex')).toBeInTheDocument();
    expect(screen.getByText('Transak')).toBeInTheDocument();
  });

  it('shows Coming soon badges for all providers (V1 constraint)', () => {
    renderWithRouter(<Buy />);
    const comingSoon = screen.getAllByText('Coming soon');
    expect(comingSoon).toHaveLength(3);
  });

  it('disables all buy buttons when providers not enabled', () => {
    renderWithRouter(<Buy />);
    const buttons = screen.getAllByText('Not available');
    expect(buttons).toHaveLength(3);
  });

  it('renders destination wallet address', () => {
    renderWithRouter(<Buy />);
    expect(screen.getByText(/destination wallet/i)).toBeInTheDocument();
  });

  it('renders provider descriptions', () => {
    renderWithRouter(<Buy />);
    expect(screen.getAllByText(/credit card/i).length).toBeGreaterThan(0);
  });
});
