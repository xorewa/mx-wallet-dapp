import { act, renderHook } from '@testing-library/react';
import axios from 'axios';
import { useGetTransactions } from '../useGetTransactions';
let address = 'account';
let apiAddress = 'http://localhost:3000';
const explorerAddress = 'https://explorer.example';
jest.mock('axios');
jest.mock('config', () => ({ transactionSize: 2, apiTimeout: 1000 }));
jest.mock('lib/sdkDapp', () => ({
  useGetAccount: () => ({ address }),
  useGetNetworkConfig: () => ({ network: { apiAddress, explorerAddress } }),
  getInterpretedTransaction: ({ transaction }: { transaction: unknown }) =>
    transaction
}));
const get = axios.get as jest.Mock;
const tx = (txHash: string) => ({ txHash });
beforeEach(() => {
  get.mockReset();
  address = 'account';
  apiAddress = 'http://localhost:3000';
});
it('loads sent and received history with log data and keeps paging until exhausted', async () => {
  get.mockResolvedValueOnce({ data: [tx('a'), tx('b')] });
  const { result } = renderHook(() =>
    useGetTransactions({ transactionSize: 2 })
  );
  await act(async () => result.current.getTransactions());
  expect(result.current.hasMore).toBe(true);
  expect(get).toHaveBeenLastCalledWith(apiAddress + '/transactions', {
    params: {
      sender: address,
      receiver: address,
      condition: 'should',
      size: 2,
      withScResults: true,
      withLogs: true
    },
    timeout: 1000
  });
  get.mockResolvedValueOnce({ data: [tx('b'), tx('c')] });
  await act(async () => result.current.loadMore());
  expect(get.mock.calls[1][1].params.from).toBe(2);
  expect(result.current.transactions).toEqual(['a', 'b', 'c'].map(tx));
  get.mockResolvedValueOnce({ data: [tx('d')] });
  await act(async () => result.current.loadMore());
  expect(get.mock.calls[2][1].params.from).toBe(4);
  expect(result.current.transactions).toEqual(['a', 'b', 'c', 'd'].map(tx));
  expect(result.current.hasMore).toBe(false);
  await act(async () => result.current.loadMore());
  expect(get).toHaveBeenCalledTimes(3);
});
it('rejects stale responses and shows an explicit retryable failure', async () => {
  let resolveOld: (result: unknown) => void = () => {};
  get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveOld = resolve;
      })
  );
  const { result, rerender } = renderHook(() => useGetTransactions());
  act(() => {
    void result.current.getTransactions();
  });
  address = 'new';
  apiAddress = 'http://localhost:3001';
  rerender();
  expect(result.current.transactions).toEqual([]);
  get.mockResolvedValueOnce({ data: [tx('new')] });
  await act(async () => result.current.getTransactions());
  await act(async () => resolveOld({ data: [tx('old')] }));
  expect(result.current.transactions).toEqual([tx('new')]);
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  get.mockRejectedValueOnce(new Error('unavailable'));
  await act(async () => result.current.getTransactions());
  expect(result.current.error).toMatch('retry');
  error.mockRestore();
});
