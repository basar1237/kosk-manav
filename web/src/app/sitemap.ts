import type { MetadataRoute } from 'next'

import { absoluteUrl } from '@/components/seo/site'
import { getCategories, getPayloadClient, getProducts, mediaUrl } from '@/lib/data'

// Ürün/kategori eklendikçe güncel kalsın (derlemede üretilir, saatte bir tazelenir)
export const revalidate = 3600

type Entry = MetadataRoute.Sitemap[number]

const STATIC_PAGES: { path: string; priority: number; changeFrequency: Entry['changeFrequency'] }[] = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/urunler', priority: 0.9, changeFrequency: 'daily' },
  { path: '/kampanyalar', priority: 0.8, changeFrequency: 'daily' },
  { path: '/mevsim-meyveleri', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/toplu-siparis', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/hakkimizda', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/iletisim', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/konum', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/sss', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/gorsel-kaynaklari', priority: 0.1, changeFrequency: 'monthly' },
]

// CMS sayfalarından ayrı rotası olanlar (/sayfa/sss yerine /sss)
const OWN_ROUTE_PAGES: Record<string, string> = { sss: '/sss' }

async function cmsEntries(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, pages] = await Promise.all([
    getProducts({ limit: 1000 }),
    getCategories(),
    getPayloadClient().then((p) => p.find({ collection: 'pages', limit: 200, depth: 0, select: { slug: true, updatedAt: true } })),
  ])
  return [
    ...categories.map((c) => ({
      url: absoluteUrl(`/kategori/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...products.map((p) => {
      const img = mediaUrl(p.images?.[0], 'card')
      return {
        url: absoluteUrl(`/urun/${p.slug ?? p.id}`),
        lastModified: p.updatedAt,
        changeFrequency: 'daily' as const,
        priority: 0.7,
        images: img ? [absoluteUrl(img)] : undefined,
      }
    }),
    // Yasal metinler ve diğer CMS sayfaları (mesafeli satış, iade, gizlilik, çerez…)
    ...pages.docs
      .filter((pg) => pg.slug && !OWN_ROUTE_PAGES[pg.slug])
      .map((pg) => ({
        url: absoluteUrl(`/sayfa/${pg.slug}`),
        lastModified: pg.updatedAt,
        changeFrequency: 'yearly' as const,
        priority: 0.3,
      })),
  ]
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = STATIC_PAGES.map((s) => ({ url: absoluteUrl(s.path), changeFrequency: s.changeFrequency, priority: s.priority }))
  try {
    return [...base, ...(await cmsEntries())]
  } catch (err) {
    // DB'ye ulaşılamazsa (ör. derleme ortamı) en azından sabit sayfalar yayınlansın
    console.error('[sitemap] CMS verisi okunamadı:', err)
    return base
  }
}
