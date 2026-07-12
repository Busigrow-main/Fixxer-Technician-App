import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/client';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
}

/**
 * Runs an async loader on mount and exposes loading/error/refresh state.
 * `reload()` shows the full-screen spinner; `refresh()` drives pull-to-refresh.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    refreshing: false,
    error: null,
  });
  const mounted = useRef(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const execute = useCallback(
    async (mode: 'load' | 'refresh') => {
      setState((prev) => ({
        ...prev,
        loading: mode === 'load' ? true : prev.loading,
        refreshing: mode === 'refresh',
        error: null,
      }));
      try {
        const data = await run();
        if (mounted.current) setState({ data, loading: false, refreshing: false, error: null });
      } catch (err) {
        const message =
          err instanceof ApiError ? err.message : 'Unexpected error. Please try again.';
        if (mounted.current)
          setState((prev) => ({ ...prev, loading: false, refreshing: false, error: message }));
      }
    },
    [run],
  );

  useEffect(() => {
    mounted.current = true;
    void execute('load');
    return () => {
      mounted.current = false;
    };
  }, [execute]);

  return {
    ...state,
    reload: () => execute('load'),
    refresh: () => execute('refresh'),
    setData: (data: T) => setState((prev) => ({ ...prev, data })),
  };
}
