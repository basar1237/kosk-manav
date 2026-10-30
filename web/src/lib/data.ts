import 'server-only'

import config from '@payload-config'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import { activeBannerWhere } from '@/collections/Banners'
import { pickMediaUrl, type MediaSize } from '@/lib/productCards'
import type { Banner, Category, Media, Product } from '@/payload-types'
import { isInSeason } from '@/shared/pricing'

export const getPayloadClient = cache(() => getPayload({ config }))

export const getSiteSettings = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'site-settings', depth: 0 })
})

export const getCategories = cache(async () => {
  const payload = await getPayloadClient()
  const [res, products] = await Promise.all([
    payload.find({ collection: 'categories', sort: 'sortOrder', limit: 50, depth: 1 }),
    payload.find({ collection: 'products', where: { active: { equals: true } }, limit: 1000, depth: 0, select: { category: true } }),
  ])
  // Yayında ürünü kalmayan kategori menüde/vitrinde görünmesin
  const used = new Set(products.docs.map((p) => (typeof p.category === 'object' ? p.category?.id : p.category)))
  return res.docs.filter((c) => used.has(c.id))
})

export async function getProducts(opts: { where?: Where; limit?: number; sort?: string } = {}) {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'products',
    where: { and: [{ active: { equals: true } }, ...(opts.where ? [opts.where] : [])] },
    limit: opts.limit ?? 100,
    sort: opts.sort ?? 'sortOrder',
    depth: 1,
  })
  return res.docs
}

export async function getSeasonalProducts(limit = 12) {
  const all = await getProducts({ where: { isSeasonal: { equals: true } }, limit: 200 })
  return all.filter((p) => isInSeason(p.seasonMonths)).slice(0, limit)
}

export async function getDiscountedProducts(limit = 12) {
  const all = await getProducts({ where: { compareAtPrice: { greater_than: 0 } }, limit: 200 })
  return all.filter((p) => (p.compareAtPrice ?? 0) > p.price).slice(0, limit)
}

// Yayında ve tarih aralığında olanlar (local API erişim kuralını atladığı için koşul açıkça verilir)
export async function getBanners(placement: Banner['placement']) {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'banners',
    where: { and: [{ placement: { equals: placement } }, activeBannerWhere()] },
    sort: 'sortOrder',
    limit: 10,
    depth: 1,
  })
  return res.docs
}

export async function getPage(slug: string) {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1 })
  return res.docs[0] ?? null
}

// Blob depolama kapalıyken (yerel geliştirme) dosyalar diskteki `media/` klasöründen
// servis edilir. Veritabanı başka ortamdan (ör. canlıdan) kopyalandıysa kayıtlı dosya
// diskte olmayabilir → 404 olan <img> kartta boş kutu bırakıyordu. Diskte olmayan
// boyutlar atlanır, hiçbiri yoksa görsel null olur ve kart emojiyi gösterir.
const LOCAL_MEDIA_DIR = path.resolve(process.cwd(), 'media')
const localFileExists = process.env.BLOB_READ_WRITE_TOKEN
  ? undefined
  : (filename: string) => {
      try {
        return existsSync(path.join(LOCAL_MEDIA_DIR, path.basename(decodeURIComponent(filename))))
      } catch {
        return false
      }
    }

export const mediaUrl = (m: number | Media | null | undefined, size?: MediaSize) => pickMediaUrl(m, size, localFileExists)

// Ürün kartı / sepet için düz (serileştirilebilir) veri
export type ProductCardData = {
  id: number
  slug: string
  name: string
  price: number
  compareAtPrice: number | null
  unit: Product['unit']
  emoji: string | null
  image: string | null
  badge: string | null
  inStock: boolean
  weightPerUnitKg: number | null
  // Adetli üründe ortalama ağırlık notu, örn. "1 adet ≈ 7–9 kg"
  approxNote: string | null
  bulkTiers: { minQty: number; unitPrice: number }[]
  categoryName: string | null
  categoryColor: string | null
}

export const toCard = (p: Product): ProductCardData => {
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

export const toBanner = (b: Banner) => ({
  id: b.id,
  title: b.title,
  subtitle: b.subtitle ?? null,
  emoji: b.emoji ?? null,
  image: mediaUrl(b.image, 'banner'),
  link: b.link ?? null,
  ctaLabel: b.ctaLabel ?? null,
  bgColor: b.bgColor ?? null,
  textColor: b.textColor ?? null,
  sponsor: b.sponsor ?? null,
})
