import type { Metadata } from 'next'

import { CourierPanel } from '@/components/courier/CourierPanel'

export const metadata: Metadata = {
  title: 'Kurye Paneli',
  description: 'Köşk Manav kurye paneli: atanan siparişler ve canlı konum paylaşımı.',
  robots: { index: false, follow: false },
}

export default function CourierPage() {
  return (
    <div className="km-container">
      <section className="km-section" style={{ paddingTop: 24 }}>
        <CourierPanel />
      </section>
    </div>
  )
}
