import { render, screen } from '@testing-library/react';

// Mock useEffect to avoid postMessage listener issues
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn((cb) => {
    const cleanup = cb();
    return typeof cleanup === 'function' ? cleanup : undefined;
  })
}));

import { Swap } from '../Swap';

describe('Swap Page', () => {
  it('renders page title', () => {
    render(<Swap />);
    expect(screen.getByText('Swap')).toBeInTheDocument();
  });

  it('renders iframe element', () => {
    render(<Swap />);
    const iframe = document.querySelector('iframe');
    expect(iframe).toBeInTheDocument();
    expect(iframe?.getAttribute('src')).toContain('xexchange.com');
  });

  it('renders powered by text', () => {
    render(<Swap />);
    expect(screen.getByText(/powered by/i)).toBeInTheDocument();
  });

  it('renders xExchange link', () => {
    render(<Swap />);
    const link = screen.getByText('xExchange');
    expect(link.getAttribute('href')).toBe('https://xexchange.com');
  });
});
