import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import '@mantine/carousel/styles.css'
import './globals.css'

import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core'
import { Analytics as VercelAnalytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import type { ReactNode } from 'react'

import { Analytics } from '@/components/Analytics'
import { CookieConsent } from '@/components/CookieConsent'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { Providers } from '@/components/Providers'
import { StoreJsonLd } from '@/components/seo/StoreJsonLd'
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/components/seo/site'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-jakarta', display: 'swap' })

// CMS verisi (header/footer dahil) en geç 60 sn'de tazelenir; içerik kaydedilince anında yenilenir
export const revalidate = 60

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Köşk Manav — Osmaniye Online Manav | Taze Meyve Sebze Kapına', template: '%s | Köşk Manav' },
  description:
    'Osmaniye Merkez\'de online manav: domates, salatalık, mevsim meyveleri ve daha fazlası kurye ile kapına. Kapıda nakit veya kartla öde, kuryeni canlı takip et.',
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
  appleWebApp: { title: SITE_NAME, statusBarStyle: 'default' },
  // Arama konsolu doğrulamaları yalnızca ortam değişkeni tanımlıysa eklenir (bkz. .env.example)
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
  // Varsayılan görsel: /og-image.png. pageMetadata() kullanan sayfalar (ürün/kategori görseli dahil) bunu ezer.
  openGraph: { type: 'website', locale: 'tr_TR', siteName: SITE_NAME, images: [DEFAULT_OG_IMAGE] },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#1f7f39' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" {...mantineHtmlProps} className={jakarta.variable}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body>
        <Providers>
          <Header />
          <main style={{ minHeight: '60vh' }}>{children}</main>
          <Footer />
          {/* Mobil alt menü sayfa sonunu örtmesin */}
          <div className="km-bottom-space" aria-hidden />
          <CookieConsent />
        </Providers>
        <StoreJsonLd />
        <Analytics />
        <VercelAnalytics />
      </body>
    </html>
  )
}
