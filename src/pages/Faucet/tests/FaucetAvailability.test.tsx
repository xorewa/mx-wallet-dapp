import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Faucet } from '../Faucet';

let mockFaucetEnabled = false;
const mockNavigate = jest.fn();
jest.mock('react-redux', () => ({
  useSelector: () => ({ activeNetwork: { faucet: mockFaucetEnabled } })
}));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate
}));
jest.mock('components/Layout/FeaturePageLayout', () => ({
  featurePageLayoutCommitClassName: 'fixture'
}));
jest.mock('localConstants', () =>
  jest.requireActual('localConstants/dataTestIds.enum')
);
jest.mock('../components/FuacetContent/FaucetContent', () => ({
  FaucetContent: () => <div>Request test funds</div>
}));

it('explains an unavailable faucet instead of silently navigating away', () => {
  mockFaucetEnabled = false;
  render(
    <MemoryRouter>
      <Faucet />
    </MemoryRouter>
  );
  expect(
    screen.getByText('Faucet is not available on this network.')
  ).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button'));
  expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
});

it('opens the funding content on a supported network', () => {
  mockFaucetEnabled = true;
  render(
    <MemoryRouter>
      <Faucet />
    </MemoryRouter>
  );
  expect(screen.getByText('Request test funds')).toBeTruthy();
});
