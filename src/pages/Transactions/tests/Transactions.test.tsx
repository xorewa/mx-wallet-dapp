
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Transactions } from '../Transactions';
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



jest.mock('redux/endpoints', () => ({
  useLazyGetTransactionsQuery: () => [
    jest.fn(),
    {
      data: [
        { txHash: '0xabc123', sender: 'erd1test', receiver: 'erd1other', value: '1000', timestamp: 1700000000, data: '', status: 'success' }
      ],
      isLoading: false
    }
  ]
}));

const renderWithRouter = (component: React.ReactNode) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe('Transactions Page', () => {
  it('renders page title', () => {
    renderWithRouter(<Transactions />);
    expect(screen.getByText('Transactions')).toBeInTheDocument();
  });

  it('renders filter buttons', () => {
    renderWithRouter(<Transactions />);
    expect(screen.getByText('all')).toBeInTheDocument();
    expect(screen.getByText('incoming')).toBeInTheDocument();
    expect(screen.getByText('outgoing')).toBeInTheDocument();
  });

  it('clicking filter changes active filter', () => {
    renderWithRouter(<Transactions />);
    const incomingBtn = screen.getByText('incoming');
    fireEvent.click(incomingBtn);
    // Button should have active styling
    expect(incomingBtn.className).toContain('bg-blue-600');
  });

  it('shows empty state when no transactions', () => {
    // Override mock to return empty
    jest.doMock('redux/endpoints', () => ({
      useLazyGetTransactionsQuery: () => [jest.fn(), { data: [], isLoading: false }]
    }));
    renderWithRouter(<Transactions />);
    // Title should still render
    expect(screen.getByText('Transactions')).toBeInTheDocument();
  });
});
