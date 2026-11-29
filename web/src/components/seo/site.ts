// SEO ortak yardımcıları: mutlak adres, sayfa metadata'sı ve JSON-LD (schema.org) şablonları.
// Sunucu bileşenlerinde ve metadata dosyalarında (sitemap/robots/generateMetadata) kullanılır.
import type { Metadata } from 'next'

import type { Product, SiteSetting } from '@/payload-types'
import { toScheduleSettings } from '@/lib/settings'

export const SITE_URL = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/+$/, '')
export const SITE_NAME = 'Köşk Manav'
export const SITE_SLOGAN = 'Bahçeden kapına, taze ve hızlı'

/** "/urun/domates" → "https://alanadi/urun/domates" (zaten mutlaksa dokunmaz) */
export const absoluteUrl = (u: string) => (/^https?:\/\//.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`)

type PageMetaInput = {
  title?: Metadata['title']
  description?: string | null
  /** Kanonik yol, ör. "/urun/domates" */
  path: string
  /** Sayfaya özel paylaşım görseli (ürün/kategori fotoğrafı). Yoksa sitenin varsayılan OG görseli kalır. */
  image?: string | null
  imageAlt?: string
}

/**
 * Sayfa metadata'sı: başlık, açıklama, kanonik adres ve (varsa) özel OG görseli.
 *
 * Not: Next metadata'yı segmentler arasında SIĞ birleştirir — `openGraph` veren sayfa,
 * layout'taki openGraph'ı (ve (frontend)/opengraph-image.tsx'in ürettiği varsayılan görseli)
 * tamamen ezer. Bu yüzden openGraph yalnızca sayfaya özel görsel varken yazılır; görselsiz
 * sayfalar layout'takini + varsayılan görseli devralır (og:title/description Next tarafından
 * sayfanın title/description'ından doldurulur).
 */
export function pageMetadata({ title, description, path, image, imageAlt }: PageMetaInput): Metadata {
  const meta: Metadata = { alternates: { canonical: path } }
  if (title !== undefined) meta.title = title
  if (description) meta.description = description
  if (image) {
    meta.openGraph = {
      type: 'website',
      locale: 'tr_TR',
      siteName: SITE_NAME,
      url: path,
      description: description ?? undefined,
      images: [{ url: absoluteUrl(image), alt: imageAlt }],
    }
  }
  return meta
}

// ---------------------------------------------------------------- JSON-LD

type Crumb = { name: string; path: string }

export const breadcrumbJsonLd = (crumbs: Crumb[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
})

// UN/CEFACT birim kodları (schema.org unitCode)
const UNIT_CODES: Record<Product['unit'], string> = { kg: 'KGM', adet: 'H87', demet: 'H87', kasa: 'H87', paket: 'H87' }

export function productJsonLd(p: Product, opts: { image: string | null; categoryName?: string | null }) {
  const url = absoluteUrl(`/urun/${p.slug ?? p.id}`)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description ?? undefined,
    image: opts.image ? [absoluteUrl(opts.image)] : undefined,
    sku: String(p.id),
    category: opts.categoryName ?? undefined,
    brand: { '@type': 'Brand', name: SITE_NAME },
    countryOfOrigin: p.origin ?? undefined,
    url,
    offers: {
      '@type': 'Offer',
      url,
      price: p.price.toFixed(2),
      priceCurrency: 'TRY',
      availability: p.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: SITE_NAME },
      areaServed: { '@type': 'City', name: 'Osmaniye' },
      // Fiyat birim başına (kg / adet / demet / kasa / paket)
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: p.price.toFixed(2),
        priceCurrency: 'TRY',
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: UNIT_CODES[p.unit], unitText: p.unit },
      },
    },
  }
}

// Admin'deki gün sırasıyla aynı (shared/constants WEEKDAYS: 0 = Pazar)
const SCHEMA_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export function storeJsonLd(s: SiteSetting) {
  const { openingHours } = toScheduleSettings(s)
  const tel = (s.phone ?? '').replace(/[^\d+]/g, '')
  const sameAs = [s.social?.instagram, s.social?.facebook, s.social?.tiktok, s.social?.youtube].filter((x): x is string => Boolean(x))
  return {
    '@context': 'https://schema.org',
    '@type': 'GroceryStore',
    '@id': `${SITE_URL}/#store`,
    name: s.storeName || SITE_NAME,
    slogan: SITE_SLOGAN,
    url: SITE_URL,
    logo: absoluteUrl('/icon.svg'),
    image: absoluteUrl('/icon.svg'),
    telephone: tel || undefined,
    email: s.email || undefined,
    priceRange: '₺',
    currenciesAccepted: 'TRY',
    paymentAccepted: 'Nakit, Kredi Kartı',
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.address || undefined,
      addressLocality: 'Merkez',
      addressRegion: 'Osmaniye',
      addressCountry: 'TR',
    },
    geo: s.storeLat != null && s.storeLng != null ? { '@type': 'GeoCoordinates', latitude: s.storeLat, longitude: s.storeLng } : undefined,
    areaServed: { '@type': 'City', name: 'Osmaniye' },
    openingHoursSpecification: openingHours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[Number(h.day)] ?? SCHEMA_DAYS[0]}`,
      opens: h.open,
      // schema.org 24:00 kabul etmez; gece yarısını geçen kapanış (ör. 01:00) olduğu gibi kalır
      closes: h.close === '24:00' ? '23:59' : h.close,
    })),
    sameAs: sameAs.length ? sameAs : undefined,
  }
}

// Site geneli WebSite şeması: arama motorlarına sitenin adını ve ana adresini tanımlar.
export const websiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: 'Köşk Manav Osmaniye',
  url: SITE_URL,
  inLanguage: 'tr-TR',
  publisher: { '@id': `${SITE_URL}/#store` },
})

export const faqJsonLd = (items: { question: string; answer: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
})
