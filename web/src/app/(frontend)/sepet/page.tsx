import type { Metadata } from 'next'

import { CheckoutSteps } from '@/components/shop/CheckoutSteps'
import { getBanners, getSiteSettings, toBanner } from '@/lib/data'

import { CartView } from './CartView'

export const metadata: Metadata = { title: 'Sepetim', robots: { index: false } }

export default async function CartPage() {
  const [banners, settings] = await Promise.all([getBanners('cart'), getSiteSettings()])
  return (
    <>
      <CheckoutSteps current={0} title="Sepetim" />
      <div className="km-container km-section" style={{ paddingTop: 16 }}>
        <CartView banner={banners[0] ? toBanner(banners[0]) : null} freeThreshold={settings.freeDeliveryThreshold ?? 750} />
      </div>
    </>
  )
}
