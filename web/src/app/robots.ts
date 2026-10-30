import type { MetadataRoute } from 'next'

import { SITE_URL } from '@/components/seo/site'

// Arama motorları: kişisel / işlem sayfaları ve paneller taranmasın.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api', '/yonetim', '/kurye', '/hesabim', '/sepet', '/odeme', '/siparis-takip', '/giris', '/kayit', '/favorilerim'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
