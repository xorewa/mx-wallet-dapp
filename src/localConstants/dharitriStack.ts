// The 5-layer Dharitri stack, shared verbatim between the Unlock screen's
// CanopyLeftPanel and the Home landing page's StackSection so the two
// screens can never drift out of sync with each other.
export const dharitriStack = [
  { name: 'Dharitri L1', description: 'Settlement & consensus' },
  { name: 'DRWA', description: 'Compliance layer' },
  {
    name: 'Solum',
    description: 'MRV — satellite · IoT · soil',
    active: true
  },
  { name: 'DugongPay', description: 'Cross-rail settlement' },
  { name: 'COME', description: 'Stable settlement asset' }
] as const;
