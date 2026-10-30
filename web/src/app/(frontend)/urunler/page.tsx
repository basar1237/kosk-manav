import type { Metadata } from 'next'

import { pageMetadata } from '@/components/seo/site'
import { ProductBrowser } from '@/components/shop/ProductBrowser'
import { PageHeader } from '@/components/ui/PageHeader'
import { getProducts, toCard } from '@/lib/data'

export const metadata: Metadata = { ...pageMetadata({ path: '/urunler' }), title: 'Tüm Ürünler', description: 'Taze meyve, sebze, yeşillik ve toplu alım ürünleri — Osmaniye Merkez’e kurye ile.' }

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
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
