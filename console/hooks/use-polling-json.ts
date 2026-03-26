'use client';

import { useCallback, useEffect, useState } from 'react';

export function usePollingJson<T>(url: string, intervalMs = 10000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (cancelled = false) => {
      try {
        const response = await fetch(url, { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error?.message ?? `Request failed with ${response.status}`);
        }
        if (!cancelled) {
          setData(payload as T);
          setError(null);
          setLoading(false);
        }
      } catch (fetchError) {
        if (!cancelled) {
          setError(fetchError instanceof Error ? fetchError.message : 'Request failed');
          setLoading(false);
        }
      }
    },
    [url]
  );

  useEffect(() => {
    let cancelled = false;
    load();
    const timer = window.setInterval(load, intervalMs);
    const handleRefresh = () => {
      void load(cancelled);
    };
    window.addEventListener('bw:refresh', handleRefresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('bw:refresh', handleRefresh);
    };
  }, [intervalMs, load]);

  return { data, error, loading, refetch: () => load(false) };
}
