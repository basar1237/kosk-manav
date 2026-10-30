import type { Metadata } from 'next'
import Link from 'next/link'

import { ALL_STATUSES, getPicking, istanbulDay } from '@/lib/picking'
import { ORDER_STATUSES } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'

import { requireAdmin } from './auth'
import { OpsStyles } from './OpsStyles'

export const metadata: Metadata = { title: 'Operasyon', robots: { index: false, follow: false } }

const fmtTime = (d: string) =>
  new Intl.DateTimeFormat('tr-TR', { timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(d))

export default async function OpsDashboardPage() {
  const { payload } = await requireAdmin('/yonetim')
  const today = istanbulDay()
  const data = await getPicking(payload, { date: today, statuses: ALL_STATUSES })
  const live = data.orders.filter((o) => o.status !== 'cancelled')
  const revenue = live.reduce((s, o) => s + o.total, 0)

  return (
    <div className="ops-wrap">
      <OpsStyles />
      <h1>Operasyon</h1>
      <div className="ops-muted">Bugün • {today}</div>

      <div className="ops-bar">
        <Link href="/yonetim/toplama" className="ops-btn">
          📋 Toplama Listesi
        </Link>
        <Link href="/yonetim/rapor" className="ops-btn">
          📊 Raporlar
        </Link>
        <Link href="/admin/collections/orders" className="ops-btn ops-ghost">
          Siparişler (panel)
        </Link>
      </div>

      <div className="ops-stats">
        <div className="ops-stat">
          <b>{live.length}</b>
          <span>Sipariş (iptal hariç)</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(revenue)}</b>
          <span>Ciro</span>
        </div>
        {ALL_STATUSES.map((s) => (
          <div className="ops-stat" key={s}>
            <b>{data.orders.filter((o) => o.status === s).length}</b>
            <span>{ORDER_STATUSES[s]}</span>
          </div>
        ))}
      </div>

      <h2>Bugünün siparişleri</h2>
      {data.orders.length === 0 ? (
        <p>Bugün henüz sipariş yok.</p>
      ) : (
        <ul className="ops-list">
          {[...data.orders].reverse().map((o) => (
            <li key={o.id}>
              <span>
                <Link href={`/yonetim/siparis/${o.id}`}>🧾 {o.orderNumber}</Link> • {fmtTime(o.createdAt)} • {o.customerName} •{' '}
                {o.neighborhood}
              </span>
              <span>
                {ORDER_STATUSES[o.status]} • {o.paymentMethod === 'cash' ? 'Nakit' : 'Kart'} • <b>{formatTL(o.total)}</b>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
