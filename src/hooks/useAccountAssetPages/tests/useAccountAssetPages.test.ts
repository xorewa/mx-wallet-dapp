import { act, renderHook } from '@testing-library/react';
import axios from 'axios';
import { useAccountAssetPages } from '../useAccountAssetPages';
jest.mock('axios');
const get = axios.get as jest.Mock;
const config = {
  apiAddress: 'http://localhost:3000',
  address: 'account',
  kind: 'tokens' as const,
  size: 2
};
const row = (identifier: string) => ({ identifier });
beforeEach(() => get.mockReset());
it('loads complete pages, deduplicates overlaps, retries and ends at the trailing page', async () => {
  get.mockResolvedValueOnce({ data: [row('a'), row('b')] });
  const { result } = renderHook(() => useAccountAssetPages(config));
  await act(async () => {});
  expect(result.current.hasMore).toBe(true);
  expect(get).toHaveBeenCalledWith(
    config.apiAddress + '/accounts/account/tokens',
    { params: { size: 2, includeMetaESDT: true } }
  );
  get.mockRejectedValueOnce(new Error('offline'));
  await act(async () => result.current.loadMore());
  expect(result.current.error).toMatch('retry');
  expect(result.current.rows).toEqual([row('a'), row('b')]);
  get.mockResolvedValueOnce({ data: [row('b'), row('c')] });
  await act(async () => result.current.loadMore());
  expect(get).toHaveBeenLastCalledWith(
    config.apiAddress + '/accounts/account/tokens',
    { params: { size: 2, includeMetaESDT: true, from: 2 } }
  );
  expect(result.current.rows).toEqual([row('a'), row('b'), row('c')]);
  get.mockResolvedValueOnce({ data: [row('d')] });
  await act(async () => result.current.loadMore());
  expect(result.current.hasMore).toBe(false);
  expect(result.current.rows).toHaveLength(4);
  await act(async () => result.current.loadMore());
  expect(get).toHaveBeenCalledTimes(4);
});
it('never exposes previous-account assets after a network or account switch', async () => {
  let finish: (value: unknown) => void = () => {};
  get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  get.mockResolvedValueOnce({ data: [row('new')] });
  const { result, rerender } = renderHook(
    (props) => useAccountAssetPages(props),
    { initialProps: { ...config, kind: 'nfts' as const } }
  );
  rerender({ ...config, kind: 'nfts', address: 'new' });
  await act(async () => {});
  expect(result.current.rows).toEqual([row('new')]);
  await act(async () => finish({ data: [row('old')] }));
  expect(result.current.rows).toEqual([row('new')]);
  expect(get).toHaveBeenLastCalledWith(
    config.apiAddress + '/accounts/new/nfts',
    { params: { size: 2, excludeMetaESDT: true } }
  );
  get.mockResolvedValueOnce({ data: [{}] });
  await act(async () => result.current.refresh());
  expect(result.current.error).toMatch('retry');
  get.mockResolvedValueOnce({ data: [] });
  await act(async () => result.current.refresh());
  expect(result.current.rows).toEqual([]);
});
it('does not query without an account or an API', async () => {
  const { rerender } = renderHook((props) => useAccountAssetPages(props), {
    initialProps: { ...config, address: '' }
  });
  rerender({ ...config, apiAddress: '' });
  expect(get).not.toHaveBeenCalled();
});
