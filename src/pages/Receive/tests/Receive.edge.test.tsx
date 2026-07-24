// Test Receive page edge case: no address
jest.mock('lib', () => ({
  useGetAccountInfo: () => ({
    address: '',
    account: null,
    websocketEvent: null
  })
}));

jest.mock('components', () => ({
  Copy: () => null
}));

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Receive } from '../Receive';

describe('Receive Page — Edge Cases', () => {
  it('shows no wallet connected message when address is empty', () => {
    render(
      <MemoryRouter>
        <Receive />
      </MemoryRouter>
    );
    expect(screen.getByText('No wallet connected')).toBeInTheDocument();
  });

  it('does not render QR code when no address', () => {
    const { container } = render(
      <MemoryRouter>
        <Receive />
      </MemoryRouter>
    );
    expect(container.querySelector('[data-testid="qr-code-mock"]')).not.toBeInTheDocument();
  });
});
