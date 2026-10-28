import type { Metadata } from 'next'

import { FavoritesClient } from '@/components/shop/FavoritesClient'
import { PageHeader } from '@/components/ui/PageHeader'

export const metadata: Metadata = {
  title: 'Favorilerim',
  description: 'Beğendiğin ürünler tek yerde.',
  robots: { index: false },
}

export default function FavoritesPage() {
  return (
    <>
      <PageHeader image="urunler" title="Favorilerim" subtitle="Beğendiklerin, bir dokunuşla sepette." crumbs={[{ label: 'Hesabım', href: '/hesabim' }, { label: 'Favorilerim' }]} />
      <div className="km-container">
        <section className="km-section">
          <FavoritesClient />
        </section>
      </div>
    </>
  )
}
