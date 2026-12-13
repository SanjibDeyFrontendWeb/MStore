"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

/**
 * useFetch("/products", { query }) → { data, error, loading, reload }
 * Re-runs whenever path or query change; cancels stale requests.
 */
export function useFetch(path, { query, skip = false } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(query || {});
  const ctrl = useRef(null);

  useEffect(() => {
    if (skip || !path) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    api(path, { query: JSON.parse(key), signal: c.signal })
      .then((res) => setData(res.data))
      .catch((err) => { if (err.name !== "AbortError") setError(err); })
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, [path, key, skip, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}

/** Debounce a fast-changing value (search boxes). */
export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
