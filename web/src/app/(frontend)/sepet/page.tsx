import type { Metadata } from 'next'

import { PageHeader } from '@/components/ui/PageHeader'
import { getBanners, getSiteSettings, toBanner } from '@/lib/data'

import { CartView } from './CartView'

export const metadata: Metadata = { title: 'Sepetim', robots: { index: false } }

export default async function CartPage() {
  const [banners, settings] = await Promise.all([getBanners('cart'), getSiteSettings()])
  return (
    <>
      <PageHeader image="mevsim" title="🧺 Sepetim" crumbs={[{ label: 'Sepet' }]} />
      <div className="km-container km-section">
        <CartView banner={banners[0] ? toBanner(banners[0]) : null} freeThreshold={settings.freeDeliveryThreshold ?? 750} />
      </div>
    </>
  )
}
