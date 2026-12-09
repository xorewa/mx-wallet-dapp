import { act, fireEvent, render, screen } from '@testing-library/react';
import { Address, Transaction } from 'lib/sdkCore';
import { NativeSwapForm } from '../NativeSwapForm';
import { Swap } from '../Swap';

const address = Address.newFromHex('01'.repeat(32)).toBech32();
const receiver = Address.newFromHex('00000000000000000500' + '02'.repeat(22));
const props = {
  address,
  apiAddress: 'http://localhost:3000',
  chainId: 'D',
  balance: '10000000000000000000',
  currency: 'EGLD',
  decimals: 18
};
const token = {
  identifier: 'WEGLD-abcdef',
  ticker: 'WEGLD',
  decimals: 18,
  balance: props.balance
};
const amount = '1000000000000000000';
const tx = new Transaction({
  sender: Address.newFromBech32(address),
  receiver,
  value: BigInt(amount),
  gasLimit: 5000000n,
  chainID: 'D',
  data: Buffer.from('wrapEgld')
});
const route = {
  tokenInID: 'EGLD',
  tokenOutID: token.identifier,
  swapType: 0,
  amountIn: amount,
  amountOut: amount,
  amountOutMin: amount,
  transactions: [{}],
  tokenRoute: ['EGLD', token.identifier]
};
let currentRoute: any;
let loading: boolean;
let routeError: boolean;
let maintenance: boolean;
let tokenError: boolean;
let graphQL: string | undefined;
let transactionStatus: string;
const getTokens = jest.fn();
const getSwapRoute = jest.fn();
const sendTransactions = jest.fn();
const auth = jest.fn();
const balances = jest.fn();
jest.mock('@multiversx/sdk-dapp-swap/hooks', () => ({
  useFilteredTokens: () => ({
    tokens: [token],
    getTokens,
    isTokensError: tokenError,
    swapConfig: {
      defaultSlippage: 1,
      minSlippage: 0.1,
      maxSlippage: 5,
      minSwapAmount: 0.01,
      slippageValues: [1, 2]
    }
  }),
  useFetchMaintenanceFlag: () => maintenance,
  useSwapRoute: () => ({
    swapRoute: currentRoute,
    isSwapRouteLoading: loading,
    isSwapRouteError: routeError,
    getSwapRoute
  })
}));
jest.mock('@multiversx/sdk-dapp-swap/components', () => ({
  SwapAuthorizationProvider: ({ children }: { children: React.ReactNode }) =>
    children
}));
jest.mock('hooks', () => ({
  useSendTransactions: () => ({ sendTransactions, transactionStatus })
}));
jest.mock('react-redux', () => ({
  useSelector: () => ({
    activeNetwork: { apiAddress: props.apiAddress, swapGraphQlAddress: graphQL }
  })
}));
jest.mock('redux/selectors', () => ({ networkSelector: jest.fn() }));
jest.mock('components/NetworkSwitcher/hooks/useSignMessage', () => ({
  useSignMessage: () => jest.fn()
}));
jest.mock('lib/sdkDapp', () => ({
  useGetAccountInfo: () => ({ address, account: { balance: props.balance } }),
  useGetNetworkConfig: () => ({
    network: { chainId: 'D', egldLabel: 'EGLD', decimals: 18 }
  }),
  refreshNativeAuthTokenLogin: () => auth()
}));
jest.mock('../swapQuote', () => {
  const actual = jest.requireActual('../swapQuote');
  return {
    ...actual,
    prepareSwapTransactions: () => [tx],
    checkSwapBalances: () => balances()
  };
});
jest.mock('@multiversx/sdk-dapp-swap/utils/createTransactionFromRaw', () =>
  jest.requireActual(
    '@multiversx/sdk-dapp-swap/__commonjs/utils/createTransactionFromRaw'
  )
);
beforeEach(() => {
  jest.resetAllMocks();
  currentRoute = route;
  loading = false;
  routeError = false;
  maintenance = false;
  tokenError = false;
  graphQL = 'https://swap.example.test/graphql';
  transactionStatus = 'idle';
  balances.mockResolvedValue('50000');
  sendTransactions.mockResolvedValue('session');
  auth.mockResolvedValue('synthetic-auth');
});
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByText(name));
const fill = () => {
  change('To token', token.identifier);
  change('Amount', '1');
};
it('authorizes only on request and resets when the configured endpoint changes', async () => {
  graphQL = undefined;
  const { rerender } = render(<Swap />);
  expect(screen.getByText(/isn't available/)).toBeTruthy();
  graphQL = 'https://swap.example.test/graphql';
  rerender(<Swap />);
  expect(auth).not.toHaveBeenCalled();
  auth.mockResolvedValueOnce(null);
  await act(async () => click('Connect to swap service'));
  expect(screen.getByRole('alert').textContent).toContain('authenticate');
  await act(async () => click('Connect to swap service'));
  expect(screen.getByText('Swap assets')).toBeTruthy();
  graphQL = 'https://other.example.test/graphql';
  rerender(<Swap />);
  expect(screen.getByText('Connect to swap service')).toBeTruthy();
});
it('reviews actual quote amounts and transaction details before signing, retries a failed submission, and discards a quote', async () => {
  render(<NativeSwapForm {...props} />);
  fill();
  click('Get swap quote');
  expect(getSwapRoute).toHaveBeenCalledWith({
    tokenInID: 'EGLD',
    tokenOutID: token.identifier,
    amountIn: amount,
    tolerancePercentage: 1
  });
  expect(sendTransactions).not.toHaveBeenCalled();
  await act(async () => click('Review swap transactions'));
  expect(screen.getByText(/Data: wrapEgld/)).toBeTruthy();
  sendTransactions.mockResolvedValueOnce(null);
  await act(async () => click('Confirm and sign swap'));
  expect(screen.getByRole('alert').textContent).toContain('not submitted');
  await act(async () => click('Confirm and sign swap'));
  expect(sendTransactions).toHaveBeenLastCalledWith([tx]);
  expect(screen.getByRole('status').textContent).toContain('submitted');
  click('Discard quote');
  expect(screen.queryByText('Swap quote')).toBeNull();
});
it('rejects invalid choices, bounds, amount and balance; supports searching and fixed output in either direction', () => {
  render(<NativeSwapForm {...props} />);
  change('Search swap tokens', 'WEGLD');
  click('Search');
  expect(getTokens).toHaveBeenLastCalledWith({ searchInput: 'WEGLD' });
  change('To token', 'EGLD');
  change('Amount', '1');
  click('Get swap quote');
  expect(screen.getByRole('alert').textContent).toContain('different');
  fill();
  change('Slippage tolerance (%)', '-1');
  click('Get swap quote');
  expect(screen.getByRole('alert').textContent).toContain('valid slippage');
  change('Slippage tolerance (%)', '10');
  click('Get swap quote');
  expect(screen.getByRole('alert').textContent).toContain('service limits');
  change('Slippage tolerance (%)', '2');
  change('Amount', '0.001');
  click('Get swap quote');
  expect(screen.getByRole('alert').textContent).toContain('minimum');
  change('Amount', '1000');
  click('Get swap quote');
  expect(screen.getByRole('alert').textContent).toContain('Insufficient');
  click('Switch tokens');
  expect(screen.getByLabelText('From token')).toHaveProperty(
    'value',
    token.identifier
  );
  change('Quote type', 'output');
  change('Amount', '1');
  click('Get swap quote');
  expect(getSwapRoute).toHaveBeenLastCalledWith({
    tokenInID: token.identifier,
    tokenOutID: 'EGLD',
    amountOut: amount,
    tolerancePercentage: 2
  });
});
it('handles unavailable routes, service maintenance, balance errors and stale quotes without signing', async () => {
  tokenError = true;
  maintenance = true;
  const { rerender } = render(<NativeSwapForm {...props} />);
  fill();
  expect(screen.getByText('Get swap quote')).toHaveProperty('disabled', true);
  click('Retry');
  expect(getTokens).toHaveBeenCalledTimes(2);
  tokenError = false;
  maintenance = false;
  loading = true;
  rerender(<NativeSwapForm {...props} />);
  click('Get swap quote');
  expect(screen.getByRole('status').textContent).toContain('Fetching');
  loading = false;
  routeError = true;
  rerender(<NativeSwapForm {...props} />);
  expect(screen.getByRole('alert').textContent).toContain('Could not fetch');
  routeError = false;
  rerender(<NativeSwapForm {...props} />);
  balances.mockRejectedValueOnce(new Error('Insufficient balance'));
  await act(async () => click('Review swap transactions'));
  expect(screen.getByRole('alert').textContent).toContain(
    'Insufficient balance'
  );
  await act(async () => click('Review swap transactions'));
  currentRoute = { ...route, amountOut: '2000000000000000000' };
  rerender(<NativeSwapForm {...props} />);
  await act(async () => click('Confirm and sign swap'));
  expect(screen.getByRole('alert').textContent).toContain('changed or expired');
  expect(sendTransactions).not.toHaveBeenCalled();
});
it('renders smart route fee metadata, changes the input token, and rejects expired and cancelled quotes', async () => {
  currentRoute = {
    ...route,
    tokenRoute: [],
    smartSwap: {
      amountOut: amount,
      amountOutMin: amount,
      source: 'local fixture',
      feeAmount: '100000000000000000',
      feeToken: { identifier: token.identifier, decimals: 18 }
    }
  };
  const { rerender } = render(<NativeSwapForm {...props} />);
  change('From token', token.identifier);
  change('From token', 'EGLD');
  fill();
  click('Get swap quote');
  expect(screen.getByText('local fixture')).toBeTruthy();
  expect(screen.getByText('0.1 ' + token.identifier)).toBeTruthy();
  const start = Date.now();
  const clock = jest.spyOn(Date, 'now').mockReturnValue(start + 31000);
  await act(async () => click('Review swap transactions'));
  expect(screen.getByRole('alert').textContent).toContain('expired');
  clock.mockRestore();
  click('Discard quote');
  click('Get swap quote');
  balances.mockRejectedValueOnce('offline');
  await act(async () => click('Review swap transactions'));
  expect(screen.getByRole('alert').textContent).toContain('Could not verify');
  await act(async () => click('Review swap transactions'));
  sendTransactions.mockRejectedValueOnce('offline');
  await act(async () => click('Confirm and sign swap'));
  expect(screen.getByRole('alert').textContent).toContain('Could not submit');
  transactionStatus = 'pending';
  rerender(<NativeSwapForm {...props} />);
  expect(screen.getByText('Confirm and sign swap')).toHaveProperty(
    'disabled',
    true
  );
  expect(screen.getByText('Discard quote')).toHaveProperty('disabled', true);
});
