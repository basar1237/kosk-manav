// Sepetin canlı fiyat önizlemesi: sunucudaki computeQuote ile birebir aynı sonuç.
import { useEffect, useRef, useState } from 'react';

import { fetchQuote } from '@/api/orders';
import type { QuoteResponse } from '@/api/types';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';

export function useQuote() {
  const items = useCart((s) => s.items);
  const couponCode = useCart((s) => s.couponCode);
  const forceCar = useCart((s) => s.forceCar);
  const token = useAuth((s) => s.token);
  const [data, setData] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const key = JSON.stringify([items.map((i) => [i.productId, i.quantity]), couponCode, forceCar, token]);

  useEffect(() => {
    if (!items.length) {
      setData(null);
      setError(null);
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    // Hızlı +/- basışlarında istek yağmurunu önlemek için kısa gecikme
    const t = setTimeout(() => {
      fetchQuote(
        { items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), couponCode: couponCode || undefined, forceCar },
        token,
      )
        .then((res) => {
          if (id !== reqId.current) return;
          setData(res);
          setError(null);
        })
        .catch((e: Error) => id === reqId.current && setError(e.message))
        .finally(() => id === reqId.current && setLoading(false));
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data, quote: data?.quote ?? null, loading, error };
}
