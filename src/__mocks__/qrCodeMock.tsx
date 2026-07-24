/**
 * Mock for react-qr-code (no jsdom SVG support)
 */
import React from 'react';

export default function QRCodeMock(_props: any) {
  return React.createElement('div', { 'data-testid': 'qr-code-mock' });
}
