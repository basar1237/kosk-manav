import type { MetadataRoute } from 'next'

import { SITE_NAME } from '@/components/seo/site'

// Web uygulama manifesti: "ana ekrana ekle", Android ikon/renkleri ve arama motorlarına
// marka adı. İkonlar scripts/generate-icons.mjs ile public/icon.svg'den üretilir.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Osmaniye Online Manav`,
    short_name: SITE_NAME,
    description: 'Osmaniye Merkez’de taze meyve ve sebze, kurye ile kapına. Kapıda nakit veya kartla ödeme.',
    lang: 'tr',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#1f7f39',
    categories: ['food', 'shopping'],
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
