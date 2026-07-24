import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Receive } from '../Receive';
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



// Wrapper with Router context
const renderWithRouter = (component: React.ReactNode) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe('Receive Page', () => {
  it('renders without crashing', () => {
    renderWithRouter(<Receive />);
    expect(screen.getByText('Receive')).toBeInTheDocument();
  });

  it('displays the address when connected', () => {
    renderWithRouter(<Receive />);
    // The mock address from sdkDappMock
    expect(screen.getByText(/erd1testaddress/i)).toBeInTheDocument();
  });

  it('renders QR code component', () => {
    renderWithRouter(<Receive />);
    expect(screen.getByTestId('qr-code-mock')).toBeInTheDocument();
  });

  it('renders address display (copy is mocked)', () => {
    renderWithRouter(<Receive />);
    // Copy component is mocked as null in tests — verify address is still shown
    expect(screen.getByText(/erd1testaddress/i)).toBeInTheDocument();
  });

  it('renders share button', () => {
    renderWithRouter(<Receive />);
    expect(screen.getByText('Share Address')).toBeInTheDocument();
  });

  it('renders scan instruction text', () => {
    renderWithRouter(<Receive />);
    expect(screen.getByText(/scan the qr code/i)).toBeInTheDocument();
  });
});
