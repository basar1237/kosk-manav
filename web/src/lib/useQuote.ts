'use client'

import { useDebouncedValue } from '@mantine/hooks'
import { useEffect, useMemo, useState } from 'react'

import { computeQuote, type Quote } from '@/shared/pricing'
import { toPricingLines, useCart } from '@/store/cart'

// Sepet tutarı: önce yerelde anında hesaplanır, ardından sunucudan (gerçek fiyat + kupon + kişisel indirim) doğrulanır.
export function useQuote() {
  const items = useCart((s) => s.items)
  const couponCode = useCart((s) => s.couponCode)
  const forceCar = useCart((s) => s.forceCar)
  const local = useMemo(() => computeQuote(toPricingLines(items), undefined, { forceCar }), [items, forceCar])
  const [server, setServer] = useState<{ quote: Quote; errors: string[]; couponError: string | null } | null>(null)
  const [loading, setLoading] = useState(false)
  const [key] = useDebouncedValue(JSON.stringify({ i: items.map((i) => [i.productId, i.quantity]), couponCode, forceCar }), 350)

  useEffect(() => {
    if (!items.length) {
      setServer(null)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    fetch('/api/orders/quote', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), couponCode, forceCar }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((j) => setServer(j))
      .catch(() => {})
      .finally(() => setLoading(false))
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { quote: server?.quote ?? local, errors: server?.errors ?? [], couponError: server?.couponError ?? null, loading, verified: Boolean(server) }
}
