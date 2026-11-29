import type { Metadata } from 'next'

import { pageMetadata } from '@/components/seo/site'
import { ProductBrowser } from '@/components/shop/ProductBrowser'
import { PageHeader } from '@/components/ui/PageHeader'
import { getProducts, toCard } from '@/lib/data'

type Props = { searchParams: Promise<{ q?: string }> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams
  return {
    ...pageMetadata({
      path: '/urunler',
      title: 'Tüm Ürünler — Taze Meyve Sebze Fiyatları',
      description: 'Taze meyve, sebze, yeşillik ve toplu alım ürünleri, günlük güncel fiyatlarla. Osmaniye Merkez’e aynı gün kurye ile kapına.',
    }),
    // Site içi arama sonuçları (/urunler?q=…) ince/kopya içerik: dizine girmesin, linkler izlensin
    ...(q ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function ProductsPage({ searchParams }: Props) {
  const { q = '' } = await searchParams
  const products = await getProducts({ limit: 500 })
  return (
    <>
      <PageHeader title={q ? `“${q}” için sonuçlar` : 'Tüm Ürünler'} subtitle="Bugün tezgâhta ne varsa burada. Fiyatlar günlük güncellenir." crumbs={[{ label: 'Ürünler' }]} />
      <div className="km-container km-section">
        <ProductBrowser key={q} products={products.map(toCard)} initialQuery={q} />
      </div>
    </>
  )
}
