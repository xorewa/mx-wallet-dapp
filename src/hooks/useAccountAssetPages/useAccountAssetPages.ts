import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { MAX_API_SIZE } from 'localConstants/api/api.constants';

export const useAccountAssetPages = <T extends { identifier: string }>({
  apiAddress,
  address,
  kind,
  refreshKey,
  size = MAX_API_SIZE
}: {
  apiAddress: string;
  address: string;
  kind: 'tokens' | 'nfts';
  refreshKey?: unknown;
  size?: number;
}) => {
  const identity = JSON.stringify([apiAddress, address, kind, size]);
  const current = useRef(identity);
  current.current = identity;
  const generation = useRef(0);
  const busy = useRef(false);
  const offset = useRef(0);
  const [loadedIdentity, setLoadedIdentity] = useState('');
  const [rows, setRows] = useState<T[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const fetchPage = async (append = false) => {
    if (
      !address ||
      !apiAddress ||
      (append && (busy.current || !hasMore || identity !== loadedIdentity))
    )
      return;
    const version = ++generation.current;
    const isCurrent = () =>
      current.current === identity && generation.current === version;
    const from = append ? offset.current : 0;
    if (!append) {
      setHasMore(false);
      offset.current = 0;
    }
    busy.current = true;
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get<T[]>(
        apiAddress.replace(/\/$/, '') +
          '/accounts/' +
          encodeURIComponent(address) +
          '/' +
          kind,
        {
          params: {
            size,
            ...(from ? { from } : {}),
            ...(kind === 'tokens'
              ? { includeMetaESDT: true }
              : { excludeMetaESDT: true })
          }
        }
      );
      if (
        !Array.isArray(data) ||
        data.some((item) => !item || typeof item.identifier !== 'string')
      )
        throw new Error('Invalid asset response');
      if (!isCurrent()) return;
      offset.current = from + data.length;
      setLoadedIdentity(identity);
      setHasMore(data.length === size);
      setRows((previous) => {
        const unique = new Map<string, T>();
        for (const item of [...(append ? previous : []), ...data])
          unique.set(item.identifier, item);
        return [...unique.values()];
      });
    } catch {
      if (isCurrent()) setError('Could not load assets. Please retry.');
    } finally {
      if (isCurrent()) {
        busy.current = false;
        setLoading(false);
      }
    }
  };
  useEffect(() => {
    void fetchPage();
    return () => {
      ++generation.current;
      busy.current = false;
    };
  }, [identity, refreshKey]);
  return {
    rows: loadedIdentity === identity ? rows : [],
    isLoading,
    hasMore: loadedIdentity === identity && hasMore,
    error,
    loadMore: () => fetchPage(true),
    refresh: () => fetchPage()
  };
};
