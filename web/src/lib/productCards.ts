// İstemci tarafı ürün kartı yardımcıları (lib/data.ts server-only olduğu için ayrı).
import type { ProductCardData } from '@/lib/data'
import type { Category, Media, Product } from '@/payload-types'

const mediaUrl = (m: number | Media | null | undefined, size?: 'thumbnail' | 'card') => {
  if (!m || typeof m !== 'object') return null
  return (size && m.sizes?.[size]?.url) || m.url || null
}

// lib/data.ts → toCard ile aynı dönüşüm (REST yanıtı için)
export const toCardClient = (p: Product): ProductCardData => {
  const cat = typeof p.category === 'object' ? (p.category as Category) : null
  return {
    id: p.id,
    slug: p.slug ?? String(p.id),
    name: p.name,
    price: p.price,
    compareAtPrice: p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : null,
    unit: p.unit,
    emoji: p.emoji ?? null,
    image: mediaUrl(p.images?.[0], 'card'),
    badge: p.badge ?? null,
    inStock: p.inStock !== false,
    weightPerUnitKg: p.weightPerUnitKg ?? null,
    bulkTiers: (p.bulkTiers ?? []).map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice })),
    categoryName: cat?.name ?? null,
    categoryColor: cat?.color ?? null,
  }
}

/** Verilen id'lerdeki yayındaki ürünleri, id sırasını koruyarak kart verisine çevirir */
export async function fetchProductCards(ids: number[]): Promise<ProductCardData[]> {
  if (!ids.length) return []
  const qs = new URLSearchParams({ 'where[id][in]': ids.join(','), depth: '1', limit: String(ids.length) })
  const res = await fetch(`/api/products?${qs}`, { credentials: 'include' })
  if (!res.ok) throw new Error('Ürünler yüklenemedi')
  const j = (await res.json()) as { docs?: Product[] }
  const byId = new Map((j.docs ?? []).map((p) => [p.id, toCardClient(p)]))
  return ids.map((id) => byId.get(id)).filter((c): c is ProductCardData => Boolean(c))
}
