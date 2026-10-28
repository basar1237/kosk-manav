import type { Metadata } from 'next'

import { AccountClient } from '@/components/account/AccountClient'
import { PageHeader } from '@/components/ui/PageHeader'
import { getSiteSettings } from '@/lib/data'
import { DEFAULT_NEIGHBORHOODS } from '@/shared/constants'

export const metadata: Metadata = {
  title: 'Hesabım',
  description: 'Profil bilgileriniz, kayıtlı adresleriniz ve siparişleriniz.',
  robots: { index: false },
}

export default async function AccountPage() {
  const settings = await getSiteSettings()
  const neighborhoods = settings.neighborhoods?.length ? settings.neighborhoods.map((n) => n.name) : DEFAULT_NEIGHBORHOODS
  return (
    <>
      <PageHeader image="giris" title="Hesabım" subtitle="Profilin, adreslerin ve siparişlerin tek yerde." crumbs={[{ label: 'Hesabım' }]} />
      <div className="km-container">
        <section className="km-section">
          <AccountClient neighborhoods={neighborhoods} />
        </section>
      </div>
    </>
  )
}
