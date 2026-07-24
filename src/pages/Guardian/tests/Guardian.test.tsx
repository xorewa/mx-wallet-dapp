
import { render, screen } from '@testing-library/react';
import { Guardian } from '../Guardian';

describe('Guardian Page', () => {
  it('renders page title', () => {
    render(<Guardian />);
    expect(screen.getByText(/guardian — on-chain 2fa/i)).toBeInTheDocument();
  });

  it('shows Not Protected status initially', () => {
    render(<Guardian />);
    expect(screen.getByText('Not Protected')).toBeInTheDocument();
  });

  it('shows guardian setup form when inactive', () => {
    render(<Guardian />);
    expect(screen.getByText('Set Up Guardian')).toBeInTheDocument();
  });

  it('renders guardian address input', () => {
    render(<Guardian />);
    expect(screen.getByPlaceholderText('erd1...')).toBeInTheDocument();
  });

  it('activates button is disabled when address empty', () => {
    render(<Guardian />);
    const button = screen.getByText('Activate Guardian');
    expect(button).toBeDisabled();
  });

  it('shows how it works instructions', () => {
    render(<Guardian />);
    expect(screen.getByText('How it works:')).toBeInTheDocument();
  });

  it('renders documentation link', () => {
    render(<Guardian />);
    const link = screen.getByText(/learn more about guardian/i);
    expect(link.getAttribute('href')).toContain('multiversx.com');
  });

  it('shows activation flow steps', () => {
    render(<Guardian />);
    expect(screen.getByText(/register a guardian address on-chain/i)).toBeInTheDocument();
    expect(screen.getByText(/wait for activation period/i)).toBeInTheDocument();
    expect(screen.getByText(/co-signing/i)).toBeInTheDocument();
  });
});
