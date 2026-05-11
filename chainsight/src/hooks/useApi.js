import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * useApi — generic hook for any API call
 * Usage:
 *   const { data, loading, error, refetch } = useApi(() => inventoryApi.list(), []);
 */
export function useApi(fetcher, deps = [], options = {}) {
  const { autoFetch = true, initialData = null, pollInterval = 0 } = options;

  const [data,    setData]    = useState(initialData);
  const [loading, setLoading] = useState(autoFetch);
  const [error,   setError]   = useState(null);
  const mountedRef = useRef(true);
  const timerRef   = useRef(null);

  const run = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetcher();
      if (mountedRef.current) setData(res?.data ?? res);
    } catch (err) {
      if (mountedRef.current) setError(err.message || 'Unknown error');
    } finally {
      if (mountedRef.current && !silent) setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    mountedRef.current = true;
    if (autoFetch) run();
    if (pollInterval > 0) {
      timerRef.current = setInterval(() => run(true), pollInterval);
    }
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [run, autoFetch, pollInterval]);

  return { data, loading, error, refetch: run };
}

/**
 * useMutation — for POST/PATCH/DELETE calls
 * Usage:
 *   const { mutate, loading, error } = useMutation(body => ordersApi.create(body));
 */
export function useMutation(mutFn, options = {}) {
  const { onSuccess, onError } = options;
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [data,    setData]    = useState(null);

  const mutate = useCallback(async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const res = await mutFn(payload);
      setData(res?.data ?? res);
      onSuccess?.(res?.data ?? res);
      return res;
    } catch (err) {
      setError(err.message || 'Unknown error');
      onError?.(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [mutFn, onSuccess, onError]);

  return { mutate, loading, error, data };
}
