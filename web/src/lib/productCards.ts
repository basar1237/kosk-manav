// İstemci tarafı ürün kartı yardımcıları (lib/data.ts server-only olduğu için ayrı).
import type { ProductCardData } from '@/lib/data'
import type { Category, Media, Product } from '@/payload-types'

export type MediaSize = 'thumbnail' | 'card' | 'banner'

// İstenen boyut yoksa (üretilmemiş / boş) sırayla denenecek yedekler. Kare kutularda
// banner kırpımı (1600x600) en son çare; banner alanında kare boyutlar en son çare.
const SIZE_FALLBACKS: Record<MediaSize, (MediaSize | 'original')[]> = {
  thumbnail: ['thumbnail', 'card', 'original'],
  card: ['card', 'original', 'thumbnail'],
  banner: ['banner', 'original', 'card'],
}

/**
 * Kullanılamaz görsel adreslerini eler ("", "null", ".../undefined") ve kendi
 * `/api/media/file/...` adreslerimizi göreli yola çevirir. Payload URL'yi
 * NEXT_PUBLIC_SERVER_URL ile mutlak üretir; site başka bir adres/portta açıldığında
 * (önizleme dağıtımı, 3000 dışı yerel port) mutlak adres boş kutu bırakıyordu.
 */
export function cleanMediaUrl(u: string | null | undefined): string | null {
  if (typeof u !== 'string') return null
  const v = u.trim()
  if (!v || /\/(null|undefined)$/.test(v) || v === 'null' || v === 'undefined') return null
  const own = v.match(/^https?:\/\/[^/]+(\/api\/media\/file\/.+)$/)
  return own ? own[1] : v
}

/**
 * Bir Media kaydından gösterilebilir ilk görsel adresini seçer. `exists` verilirse
 * (sunucuda, yerel disk depolamasında) dosyası olmayan boyutlar atlanır; hiçbiri
 * yoksa null döner → kart emojiye düşer.
 */
export function pickMediaUrl(
  m: number | Media | null | undefined,
  size?: MediaSize,
  exists?: (filename: string) => boolean,
): string | null {
  if (!m || typeof m !== 'object') return null
  const order = size ? SIZE_FALLBACKS[size] : (['original', 'card', 'thumbnail'] as const)
  for (const key of order) {
    const src = key === 'original' ? m : m.sizes?.[key]
    const url = cleanMediaUrl(src?.url)
    if (!url) continue
    if (exists && src?.filename && !exists(src.filename)) continue
    return url
  }
  return null
}

const mediaUrl = (m: number | Media | null | undefined, size?: MediaSize) => pickMediaUrl(m, size)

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
    approxNote: p.approxNote?.trim() || null,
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
