import type { Metadata } from 'next'

import { RegisterForm } from '@/components/account/RegisterForm'
import { safeNext } from '@/components/account/StatusBadge'
import { PageHeader } from '@/components/ui/PageHeader'

export const metadata: Metadata = {
  title: 'Üye Ol',
  description: 'Köşk Manav’a ücretsiz üye olun: adreslerinizi kaydedin, siparişlerinizi takip edin, kampanyalardan haberdar olun.',
  robots: { index: false },
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams
  return (
    <>
      <PageHeader image="giris" title="Üye Ol" subtitle="Bir dakikada hesabını oluştur, Osmaniye’nin manavı cebinde olsun." crumbs={[{ label: 'Üye Ol' }]} />
      <div className="km-container">
        <section className="km-section">
          <RegisterForm next={safeNext(next)} />
        </section>
      </div>
    </>
  )
}
