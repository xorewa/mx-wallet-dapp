// Mock dependencies to break circular import chain
jest.mock('components', () => ({
  MxLink: ({ children }: any) => children,
  OutputContainer: ({ children }: any) => children
}));

jest.mock('lib', () => ({
  useGetAccountInfo: () => ({
    address: 'erd1testaddress123456789',
    websocketEvent: null
  }),
  formatAmount: (value: any) => String(value)
}));

jest.mock('redux/endpoints', () => ({
  useLazyGetTokensQuery: () => [
    jest.fn(),
    {
      data: [
        { identifier: 'TEST-abc123', balance: '1000000', decimals: 6, name: 'Test Token', ticker: 'TEST' },
        { identifier: 'EGLD-abcdef', balance: '2000000000000000000', decimals: 18, name: 'Wrapped EGLD', ticker: 'WEGLD' }
      ],
      isLoading: false
    }
  ]
}));

jest.mock('routes', () => ({
  routeNames: { issueToken: '/issue-token', send: '/send' },
  routes: []
}));

jest.mock('localConstants', () => ({
  DataTestIdsEnum: { issueTokenBtn: 'issueTokenBtn', tokensPage: 'tokensPage' },
  DECIMALS: 18,
  DIGITS: 4,
  ZERO: '0',
  TOKENS_ENDPOINT: 'tokens'
}));

import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Tokens } from '../Tokens';

const renderWithRouter = (component: React.ReactNode) => {
  return render(<MemoryRouter>{component}</MemoryRouter>);
};

describe('Tokens Page', () => {
  it('renders page title', () => {
    renderWithRouter(<Tokens />);
    expect(screen.getByText('Tokens')).toBeInTheDocument();
  });

  it('renders token table with correct headers', () => {
    renderWithRouter(<Tokens />);
    expect(screen.getByText('Identifier')).toBeInTheDocument();
    expect(screen.getByText('Balance')).toBeInTheDocument();
    expect(screen.getByText('Decimals')).toBeInTheDocument();
  });

  it('renders token data rows', () => {
    renderWithRouter(<Tokens />);
    expect(screen.getByText('TEST-abc123')).toBeInTheDocument();
    expect(screen.getByText('EGLD-abcdef')).toBeInTheDocument();
  });

  it('renders Issue Token button', () => {
    renderWithRouter(<Tokens />);
    expect(screen.getByText('Issue Token')).toBeInTheDocument();
  });

  it('renders Send links for each token', () => {
    renderWithRouter(<Tokens />);
    const sendLinks = screen.getAllByText('Send');
    expect(sendLinks).toHaveLength(2);
  });

  it('opens detail modal when token row clicked', () => {
    renderWithRouter(<Tokens />);
    fireEvent.click(screen.getByText('TEST-abc123'));
    expect(screen.getByText('Identifier:')).toBeInTheDocument();
  });
});
