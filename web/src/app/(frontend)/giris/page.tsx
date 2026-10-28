import type { Metadata } from 'next'

import { LoginForm } from '@/components/account/LoginForm'
import { safeNext } from '@/components/account/StatusBadge'
import { PageHeader } from '@/components/ui/PageHeader'

export const metadata: Metadata = {
  title: 'Giriş Yap',
  description: 'Köşk Manav hesabınıza giriş yapın; siparişlerinizi, adreslerinizi ve size özel indirimlerinizi görün.',
  robots: { index: false },
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams
  return (
    <>
      <PageHeader image="giris" title="Giriş Yap" crumbs={[{ label: 'Giriş' }]} />
      <div className="km-container">
        <section className="km-section">
          <LoginForm next={safeNext(next)} />
        </section>
      </div>
    </>
  )
}
