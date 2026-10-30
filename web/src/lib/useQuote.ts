'use client'

import { useDebouncedValue } from '@mantine/hooks'
import { useEffect, useMemo, useState } from 'react'

import { computeQuote, type Quote } from '@/shared/pricing'
import { toPricingLines, useCart } from '@/store/cart'

// Sepet tutarı: önce yerelde anında hesaplanır, ardından sunucudan (gerçek fiyat + kupon + kişisel indirim) doğrulanır.
// phone: ödeme sayfasında girilince "sadece ilk sipariş" kuponları sipariş onayından önce kontrol edilir
export function useQuote(opts: { phone?: string } = {}) {
  const items = useCart((s) => s.items)
  const couponCode = useCart((s) => s.couponCode)
  const forceCar = useCart((s) => s.forceCar)
  const digits = (opts.phone ?? '').replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '')
  const phone = digits.length === 10 ? digits : undefined
  const local = useMemo(() => computeQuote(toPricingLines(items), undefined, { forceCar }), [items, forceCar])
  const [server, setServer] = useState<{ quote: Quote; errors: string[]; couponError: string | null } | null>(null)
  // Son tamamlanan (başarılı ya da hatalı) isteğin anahtarı → bekleyen istek var mı buradan çıkar
  const [doneKey, setDoneKey] = useState<string | null>(null)
  const [key] = useDebouncedValue(JSON.stringify({ i: items.map((i) => [i.productId, i.quantity]), couponCode, forceCar, phone }), 350)

  // Sepet boşalınca eski sunucu tutarı unutulur (render sırasında; tekrar dolunca önce yerel tutar görünür)
  const empty = !items.length
  if (empty && server) setServer(null)

  useEffect(() => {
    if (!items.length) return
    const ctrl = new AbortController()
    fetch('/api/orders/quote', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), couponCode, forceCar, phone }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((j) => setServer(j))
      .catch(() => {})
      .finally(() => setDoneKey(key))
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { quote: server?.quote ?? local, errors: server?.errors ?? [], couponError: server?.couponError ?? null, loading: !empty && doneKey !== key, verified: Boolean(server) }
}
