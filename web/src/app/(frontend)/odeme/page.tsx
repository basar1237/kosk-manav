import type { Metadata } from 'next'

import { CheckoutSteps } from '@/components/shop/CheckoutSteps'
import { getSiteSettings } from '@/lib/data'

import { CheckoutForm } from './CheckoutForm'

export const metadata: Metadata = { title: 'Siparişi Tamamla', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getSiteSettings()
  return (
    <>
      <CheckoutSteps current={1} title="Siparişi tamamla" subtitle="Ödeme kapıda: nakit veya kart · Sadece Osmaniye Merkez" />
      <div className="km-container km-section" style={{ paddingTop: 16 }}>
        <CheckoutForm neighborhoods={(settings.neighborhoods ?? []).map((n) => n.name)} acceptingOrders={settings.acceptingOrders !== false} />
      </div>
    </>
  )
}
