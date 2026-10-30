'use client'

import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import type { ProductCardData } from '@/lib/data'
import { fetchProductCards } from '@/lib/productCards'
import type { Order } from '@/payload-types'

import { ProductCard } from './ProductCard'
import { SectionHeader } from './ProductGrid'

const productIdOf = (p: NonNullable<Order['items']>[number]['product']) => (typeof p === 'object' && p ? p.id : p)

/** Giriş yapmış müşteri için son 10 siparişinden en sık aldığı ürünler */
export function FrequentlyBought() {
  const { customer } = useAuth()
  const customerId = customer?.id
  // Kartlar hangi müşteri için çekildiyse onunla saklanır → çıkış / hesap değişiminde eski öneri görünmez
  const [result, setResult] = useState<{ customerId: number; cards: ProductCardData[] } | null>(null)
  const cards = customerId && result?.customerId === customerId ? result.cards : []

  useEffect(() => {
    if (!customerId) return
    let alive = true
    ;(async () => {
      try {
        const res = await fetch('/api/orders?sort=-createdAt&depth=0&limit=10', { credentials: 'include' })
        if (!res.ok) return
        const { docs = [] } = (await res.json()) as { docs?: Order[] }
        // Sipariş sayısına göre sırala; eşitlikte daha yeni sipariş öne
        const score = new Map<number, { count: number; recent: number }>()
        docs.forEach((o, idx) => {
          const seen = new Set<number>()
          for (const it of o.items ?? []) {
            const id = productIdOf(it.product)
            if (typeof id !== 'number' || seen.has(id)) continue
            seen.add(id)
            const cur = score.get(id) ?? { count: 0, recent: idx }
            score.set(id, { count: cur.count + 1, recent: Math.min(cur.recent, idx) })
          }
        })
        const ids = [...score.entries()]
          .sort((a, b) => b[1].count - a[1].count || a[1].recent - b[1].recent)
          .slice(0, 10)
          .map(([id]) => id)
        const c = await fetchProductCards(ids)
        if (alive) setResult({ customerId, cards: c })
      } catch {
        // öneri satırı opsiyonel — hata olursa gösterme
      }
    })()
    return () => {
      alive = false
    }
  }, [customerId])

  if (!customer || !cards.length) return null
  return (
    <section className="km-section" style={{ paddingTop: 4 }}>
      <SectionHeader title="Sık aldıkların" href="/hesabim" cta="Siparişlerim" />
      <div className="km-chip-scroll" style={{ gap: 14, paddingBottom: 4 }}>
        {cards.map((p) => (
          <div key={p.id} style={{ flex: '0 0 auto', width: 'clamp(150px, 42vw, 190px)' }}>
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  )
}
