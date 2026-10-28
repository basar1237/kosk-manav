import { useEffect, useRef } from 'react';

// Ekran açıkken belirli aralıklarla fn'i çalıştırır
export function usePolling(fn: () => void | Promise<void>, intervalMs: number, enabled = true) {
  const saved = useRef(fn);
  useEffect(() => {
    saved.current = fn;
  });
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => void saved.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
}
