import 'server-only'

import config from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type { Banner, Category, Media, Product } from '@/payload-types'
import { isInSeason } from '@/shared/pricing'

export const getPayloadClient = cache(() => getPayload({ config }))

export const getSiteSettings = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'site-settings', depth: 0 })
})

export const getCategories = cache(async () => {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'categories', sort: 'sortOrder', limit: 50, depth: 1 })
  return res.docs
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

export async function getBanners(placement: Banner['placement']) {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()
  const res = await payload.find({
    collection: 'banners',
    where: {
      and: [
        { placement: { equals: placement } },
        { active: { equals: true } },
        { or: [{ startsAt: { exists: false } }, { startsAt: { less_than_equal: now } }] },
        { or: [{ endsAt: { exists: false } }, { endsAt: { greater_than_equal: now } }] },
      ],
    },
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

export const mediaUrl = (m: number | Media | null | undefined, size?: 'thumbnail' | 'card' | 'banner') => {
  if (!m || typeof m !== 'object') return null
  return (size && m.sizes?.[size]?.url) || m.url || null
}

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
