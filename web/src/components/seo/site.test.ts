import { describe, expect, it } from 'vitest'

import type { Product } from '@/payload-types'
import { DEFAULT_OG_IMAGE, metaDescription, pageMetadata, productJsonLd } from '@/components/seo/site'

describe('metaDescription', () => {
  it('returns undefined for empty input', () => {
    expect(metaDescription(null)).toBeUndefined()
    expect(metaDescription('   ')).toBeUndefined()
  })

  it('collapses whitespace and keeps short text as is', () => {
    expect(metaDescription('  Taze\n  domates  ')).toBe('Taze domates')
  })

  it('cuts long text at a word boundary within the limit', () => {
    const long = 'Osmaniye Merkez taze meyve sebze '.repeat(10)
    const out = metaDescription(long)!
    expect(out.length).toBeLessThanOrEqual(160)
    expect(out.endsWith('…')).toBe(true)
    expect(out).not.toMatch(/\s…$/)
  })
})

describe('pageMetadata', () => {
  it('always sets canonical and og:url, falling back to the default OG image', () => {
    const m = pageMetadata({ path: '/hakkimizda' })
    expect(m.alternates?.canonical).toBe('/hakkimizda')
    expect(m.openGraph?.url).toBe('/hakkimizda')
    expect(m.openGraph?.images).toEqual([DEFAULT_OG_IMAGE])
  })

  it('uses the page image when given', () => {
    const m = pageMetadata({ path: '/urun/domates', image: '/api/media/file/domates.jpg', imageAlt: 'Domates' })
    const [img] = m.openGraph?.images as { url: string; alt: string }[]
    expect(img.url).toMatch(/\/api\/media\/file\/domates\.jpg$/)
    expect(img.alt).toBe('Domates')
  })
})

describe('productJsonLd', () => {
  const product = { id: 7, slug: 'domates', name: 'Domates', price: 45, unit: 'kg', inStock: true } as unknown as Product

  it('includes shipping details from settings and a return policy', () => {
    const ld = productJsonLd(product, { image: null, settings: { motorDeliveryFee: 30, freeDeliveryThreshold: 600 } })
    const [paid, free] = ld.offers.shippingDetails
    expect(paid.shippingRate.value).toBe('30.00')
    expect(free.shippingRate.value).toBe('0.00')
    expect(free.eligibleTransactionVolume?.minPrice).toBe('600.00')
    expect(ld.offers.hasMerchantReturnPolicy.applicableCountry).toBe('TR')
  })

  it('falls back to default pricing without settings', () => {
    const ld = productJsonLd(product, { image: null })
    expect(Number(ld.offers.shippingDetails[0].shippingRate.value)).toBeGreaterThan(0)
  })
})
