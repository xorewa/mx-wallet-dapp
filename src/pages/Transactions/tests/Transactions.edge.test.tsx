// Test Transactions page edge case: loading state
jest.mock('components/OutputContainer', () => ({
  OutputContainer: ({ children, isLoading }: any) => isLoading ? 'Loading...' : children
}));

jest.mock('components/sdkDapp.components', () => ({
  TransactionRow: () => null
}));

jest.mock('lib', () => ({
  useGetAccountInfo: () => ({
    address: 'erd1testaddress123456789',
    websocketEvent: null
  }),
  useGetNetworkConfig: () => ({
    network: { explorerAddress: 'https://devnet-explorer.multiversx.com' }
  }),
  getInterpretedTransaction: (tx: any) => tx
}));

jest.mock('components/sdkDapp.components', () => ({
  TransactionRow: () => null
}));

jest.mock('redux/endpoints', () => ({
  useLazyGetTransactionsQuery: () => [jest.fn(), { data: undefined, isLoading: true }]
}));

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Transactions } from '../Transactions';

describe('Transactions Page — Edge Cases', () => {
  it('renders title during loading', () => {
    render(
      <MemoryRouter>
        <Transactions />
      </MemoryRouter>
    );
    expect(screen.getByText('Transactions')).toBeInTheDocument();
  });

  it('renders filter buttons during loading', () => {
    render(
      <MemoryRouter>
        <Transactions />
      </MemoryRouter>
    );
    expect(screen.getByText('all')).toBeInTheDocument();
    expect(screen.getByText('incoming')).toBeInTheDocument();
    expect(screen.getByText('outgoing')).toBeInTheDocument();
  });
});
