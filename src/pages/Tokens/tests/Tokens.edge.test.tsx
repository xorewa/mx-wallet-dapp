jest.mock('routes', () => ({
  routeNames: { issueToken: '/issue-token', send: '/send', unlock: '/unlock', dashboard: '/dashboard' },
  routes: []
}));


import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Tokens } from '../Tokens';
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
  useLazyGetTokensQuery: () => [jest.fn(), { data: [], isLoading: false }]
}));

describe('Tokens Page — Edge Cases', () => {
  it('shows no tokens found message', () => {
    render(
      <MemoryRouter>
        <Tokens />
      </MemoryRouter>
    );
    expect(screen.getByText('No tokens found')).toBeInTheDocument();
  });

  it('shows Issue Token link in empty state', () => {
    render(
      <MemoryRouter>
        <Tokens />
      </MemoryRouter>
    );
    const links = screen.getAllByText('Issue Token');
    expect(links.length).toBeGreaterThanOrEqual(1);
  });
});
