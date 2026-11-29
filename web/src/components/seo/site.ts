// SEO ortak yardımcıları: mutlak adres, sayfa metadata'sı ve JSON-LD (schema.org) şablonları.
// Sunucu bileşenlerinde ve metadata dosyalarında (sitemap/robots/generateMetadata) kullanılır.
import type { Metadata } from 'next'

import type { Product, SiteSetting } from '@/payload-types'
import { toScheduleSettings } from '@/lib/settings'
import { DEFAULT_PRICING } from '@/shared/pricing'

export const SITE_URL = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/+$/, '')
export const SITE_NAME = 'Köşk Manav'
export const SITE_SLOGAN = 'Bahçeden kapına, taze ve hızlı'

/** "/urun/domates" → "https://alanadi/urun/domates" (zaten mutlaksa dokunmaz) */
export const absoluteUrl = (u: string) => (/^https?:\/\//.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`)

/** Kare logo (public/icon-512.png): Google işletme kartı ve manifest için raster logo. */
export const LOGO_PATH = '/icon-512.png'

/** Varsayılan paylaşım görseli (app/og-image.png/route.tsx üretir) */
export const DEFAULT_OG_IMAGE = { url: '/og-image.png', width: 1200, height: 630, alt: `${SITE_NAME} — ${SITE_SLOGAN}` }

/**
 * Meta açıklama: boşlukları sadeleştirir, arama sonucunda kesilmesin diye ~160 karakterde
 * kelime sınırından kısaltır. Boş/null girdi için undefined döner.
 */
export function metaDescription(text: string | null | undefined, max = 160): string | undefined {
  const t = (text ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return undefined
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:—–-]+$/, '')}…`
}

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
 * Sayfa metadata'sı: başlık, açıklama, kanonik adres, og:url ve paylaşım görseli.
 *
 * Not: Next metadata'yı segmentler arasında SIĞ birleştirir — `openGraph` veren sayfa,
 * layout'taki openGraph'ı tamamen ezer. Bu yüzden görseli olmayan sayfalarda varsayılan
 * görsel (DEFAULT_OG_IMAGE) açıkça yazılır.
 * og:title / og:description verilmezse Next sayfanın title/description'ından doldurur
 * (sayfalar `...pageMetadata()` sonrasında title/description eklese de çalışır).
 */
export function pageMetadata({ title, description, path, image, imageAlt }: PageMetaInput): Metadata {
  const desc = metaDescription(description)
  const meta: Metadata = {
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'tr_TR',
      siteName: SITE_NAME,
      url: path,
      description: desc,
      images: [image ? { url: absoluteUrl(image), alt: imageAlt } : DEFAULT_OG_IMAGE],
    },
  }
  if (title !== undefined) meta.title = title
  if (desc) meta.description = desc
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

/**
 * Teslimat bilgisi (Google ürün/satıcı listelemeleri "shippingDetails" önerir): Osmaniye içi
 * motor kurye, ücret ve ücretsiz teslimat eşiği yönetim panelindeki ayarlardan gelir.
 */
function shippingDetailsJsonLd(s: Pick<SiteSetting, 'motorDeliveryFee' | 'freeDeliveryThreshold'>) {
  const fee = s.motorDeliveryFee ?? DEFAULT_PRICING.motorDeliveryFee
  const freeAbove = s.freeDeliveryThreshold ?? DEFAULT_PRICING.freeDeliveryThreshold
  const destination = { '@type': 'DefinedRegion', addressCountry: 'TR', addressRegion: 'Osmaniye' }
  // Aynı gün teslimat: hazırlık + yol, gün cinsinden 0
  const deliveryTime = {
    '@type': 'ShippingDeliveryTime',
    handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' },
    transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
  }
  const rate = (value: number) => ({ '@type': 'MonetaryAmount', value: value.toFixed(2), currency: 'TRY' })
  return [
    { '@type': 'OfferShippingDetails', shippingRate: rate(fee), shippingDestination: destination, deliveryTime },
    {
      '@type': 'OfferShippingDetails',
      shippingRate: rate(0),
      shippingDestination: destination,
      deliveryTime,
      // Sepet tutarı eşiği geçince ücretsiz
      eligibleTransactionVolume: { '@type': 'PriceSpecification', minPrice: freeAbove.toFixed(2), priceCurrency: 'TRY' },
    },
  ]
}

// İade: taze ürün kapıda kontrol edilir, beğenilmeyen kuryeye ücretsiz iade edilir; sorun
// teslimden sonra 24 saat içinde bildirilir (/sayfa/iade, S.S.S.).
const returnPolicyJsonLd = () => ({
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'TR',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 1,
  returnFees: 'https://schema.org/FreeReturn',
  merchantReturnLink: absoluteUrl('/sayfa/iade'),
})

export function productJsonLd(
  p: Product,
  opts: {
    image: string | null
    categoryName?: string | null
    settings?: Pick<SiteSetting, 'motorDeliveryFee' | 'freeDeliveryThreshold'> | null
  },
) {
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
      shippingDetails: shippingDetailsJsonLd(opts.settings ?? {}),
      hasMerchantReturnPolicy: returnPolicyJsonLd(),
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
    // Google logo/görsel için raster (PNG/JPG) bekler; SVG kabul etmez
    logo: absoluteUrl(LOGO_PATH),
    image: [absoluteUrl(DEFAULT_OG_IMAGE.url), absoluteUrl(LOGO_PATH)],
    hasMap: s.storeLat != null && s.storeLng != null ? `https://www.google.com/maps?q=${s.storeLat},${s.storeLng}` : undefined,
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
