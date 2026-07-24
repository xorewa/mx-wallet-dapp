
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PasskeyLoginButton } from '../PasskeyLoginButton';

// Mock WebAuthn support
beforeAll(() => {
  Object.defineProperty(window, 'PublicKeyCredential', {
    value: function() {},
    writable: true
  });
  Object.defineProperty(navigator, 'credentials', {
    value: {},
    writable: true
  });
});

describe('PasskeyLoginButton', () => {
  it('renders button with default text', () => {
    render(<PasskeyLoginButton />);
    expect(screen.getByText('Passkey')).toBeInTheDocument();
  });

  it('renders button with custom text', () => {
    render(<PasskeyLoginButton loginButtonText='Use Passkey' />);
    expect(screen.getByText('Use Passkey')).toBeInTheDocument();
  });

  it('calls onLoginRedirect when login succeeds', async () => {
    const mockRedirect = jest.fn();
    render(<PasskeyLoginButton onLoginRedirect={mockRedirect} />);
    fireEvent.click(screen.getByText('Passkey'));
    await waitFor(() => {
      expect(mockRedirect).toHaveBeenCalled();
    });
  });

  it('shows Connecting... when loading', async () => {
    render(<PasskeyLoginButton />);
    fireEvent.click(screen.getByText('Passkey'));
    await waitFor(() => {
      expect(screen.getByText('Connecting...')).toBeInTheDocument();
    });
  });
});
