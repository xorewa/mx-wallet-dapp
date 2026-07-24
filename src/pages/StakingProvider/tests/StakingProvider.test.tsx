// Test Staking Provider detail page
jest.mock('components', () => ({
  OutputContainer: ({ children, isLoading }: any) => isLoading ? 'Loading...' : children
}));

jest.mock('lib', () => ({
  useGetAccountInfo: () => ({
    address: 'erd1testaddress123456789'
  }),
  useGetNetworkConfig: () => ({
    network: { id: 'devnet' }
  })
}));

jest.mock('redux/endpoints', () => ({
  useLazyGetStakingProvidersQuery: () => [
    jest.fn(),
    {
      data: [
        { provider: 'erd1qqqqqqqqqqqqqpgqp1provider001', apr: 0.095, fee: 0.1, delegationCap: '1000000000000000000000' }
      ],
      isLoading: false
    }
  ]
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ provider: 'erd1qqqqqqqqqqqqqpgqp1provider001' })
}));

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StakingProvider } from '../StakingProvider';

const renderWithRouter = (component: React.ReactNode) => {
  return render(
    <MemoryRouter initialEntries={['/staking-provider/erd1qqqqqqqqqqqqqpgqp1provider001']}>
      {component}
    </MemoryRouter>
  );
};

describe('Staking Provider Detail Page', () => {
  it('renders title', () => {
    renderWithRouter(<StakingProvider />);
    expect(screen.getByText('Staking Provider')).toBeInTheDocument();
  });

  it('renders delegate form', () => {
    renderWithRouter(<StakingProvider />);
    expect(screen.getByText('Delegate')).toBeInTheDocument();
  });

  it('delegate button is disabled with no amount', () => {
    renderWithRouter(<StakingProvider />);
    const btn = screen.getByText(/delegate 0 xegld/i);
    expect(btn).toBeDisabled();
  });
});
