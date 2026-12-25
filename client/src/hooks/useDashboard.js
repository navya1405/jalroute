import { useCallback, useEffect, useRef, useState } from 'react';
import { loadDashboard } from '../api.js';

/** Loads everything together, so the map, table and incidents always agree. */
export function useDashboard() {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const call = ++latest.current;
    setState((old) => ({ ...old, loading: true }));
    try {
      const data = await loadDashboard();
      // A newer call may have started; an older answer must not overwrite it.
      if (call === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      // Keep the last good data on screen.
      if (call === latest.current) setState((old) => ({ ...old, error, loading: false }));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { ...state, refresh };
}
