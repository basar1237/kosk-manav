import type { Metadata } from 'next'

import { PageHeader } from '@/components/ui/PageHeader'
import { getSiteSettings } from '@/lib/data'

import { CheckoutForm } from './CheckoutForm'

export const metadata: Metadata = { title: 'Siparişi Tamamla', robots: { index: false } }

export default async function CheckoutPage() {
  const settings = await getSiteSettings()
  return (
    <>
      <PageHeader image="giris" title="Siparişi Tamamla" subtitle="Kapıda nakit veya kartla ödeme • Osmaniye Merkez" crumbs={[{ label: 'Sepet', href: '/sepet' }, { label: 'Ödeme' }]} />
      <div className="km-container km-section">
        <CheckoutForm neighborhoods={(settings.neighborhoods ?? []).map((n) => n.name)} acceptingOrders={settings.acceptingOrders !== false} />
      </div>
    </>
  )
}
