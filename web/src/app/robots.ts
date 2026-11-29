import type { MetadataRoute } from 'next'

import { SITE_URL } from '@/components/seo/site'

// Arama motorları: kişisel / işlem sayfaları ve paneller taranmasın.
export default function robots(): MetadataRoute.Robots {
  // Vercel önizleme dağıtımları (*.vercel.app) canlı sitenin kopyası; dizine girmesin
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: {
      userAgent: '*',
      // Ürün/kategori görselleri /api/media/file/ altından sunulur. /api engelli olsa da en
      // uzun eşleşen kural kazandığı için görseller taranabilir kalır (Google Görseller,
      // ürün zengin sonuçları ve sitemap'teki image:image adresleri için şart).
      allow: ['/', '/api/media/file/'],
      disallow: ['/admin', '/api', '/yonetim', '/kurye', '/hesabim', '/sepet', '/odeme', '/siparis-takip', '/giris', '/kayit', '/favorilerim'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
