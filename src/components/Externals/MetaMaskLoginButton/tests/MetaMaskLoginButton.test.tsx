// Mock window.open for jsdom
(window as any).open = jest.fn();

import { render, screen } from '@testing-library/react';
import { MetaMaskLoginButton } from '../MetaMaskLoginButton';

describe('MetaMaskLoginButton', () => {
  it('renders button with default text', () => {
    render(<MetaMaskLoginButton />);
    expect(screen.getByText('MetaMask')).toBeInTheDocument();
  });

  it('renders button with custom text', () => {
    render(<MetaMaskLoginButton loginButtonText='Connect MetaMask' />);
    expect(screen.getByText('Connect MetaMask')).toBeInTheDocument();
  });

  it('button is not disabled initially', () => {
    render(<MetaMaskLoginButton />);
    const button = screen.getByText('MetaMask');
    expect(button).not.toBeDisabled();
  });

  it('renders with data-testid', () => {
    render(<MetaMaskLoginButton data-testid='mm-btn' />);
    expect(screen.getByTestId('mm-btn')).toBeInTheDocument();
  });

  // Dynamic import test skipped — requires Vite module resolution mock
  // The provider is lazy-loaded via await import('@multiversx/sdk-metamask-provider')
  // which isn't supported in Jest CJS without additional transform config
});
