import type { Metadata } from 'next'
import Link from 'next/link'

import { getPicking, groupByCategory, normalizeDate } from '@/lib/picking'
import { formatTL } from '@/shared/pricing'

import { requireAdmin } from '../auth'
import { OpsStyles } from '../OpsStyles'
import { PrintButton } from '../PrintButton'

export const metadata: Metadata = { title: 'Toplama Listesi', robots: { index: false, follow: false } }

const fmtQty = (n: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(n)
const fmtDay = (d: string) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(
    new Date(`${d}T00:00:00Z`),
  )

export default async function PickingPage({ searchParams }: { searchParams: Promise<{ tarih?: string | string[] }> }) {
  const { payload } = await requireAdmin('/yonetim/toplama')
  const { tarih } = await searchParams
  const date = normalizeDate(Array.isArray(tarih) ? tarih[0] : tarih)
  const data = await getPicking(payload, { date })
  const groups = await groupByCategory(payload, data.products)

  return (
    <div className="ops-wrap">
      <OpsStyles page="@media print { @page { size: A4; margin: 12mm; } }" />
      <div className="ops-bar ops-noprint">
        <Link href="/yonetim" className="ops-btn ops-ghost">
          ← Operasyon
        </Link>
        <form method="get" action="/yonetim/toplama">
          <label htmlFor="tarih" className="ops-muted">
            Tarih
          </label>
          <input id="tarih" type="date" name="tarih" defaultValue={date} />
          <button type="submit" className="ops-btn ops-ghost">
            Göster
          </button>
        </form>
        <PrintButton />
      </div>

      <h1>Toplama Listesi</h1>
      <div className="ops-muted">
        {fmtDay(date)} • Durum: Alındı / Onaylandı / Hazırlanıyor
      </div>

      <div className="ops-stats">
        <div className="ops-stat">
          <b>{data.orderCount}</b>
          <span>Sipariş</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(data.totalRevenue)}</b>
          <span>Ciro</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(data.cashTotal)}</b>
          <span>Kapıda nakit</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(data.cardTotal)}</b>
          <span>Kapıda kart</span>
        </div>
      </div>

      {groups.length === 0 ? (
        <p>Bu tarih için toplanacak sipariş yok.</p>
      ) : (
        <table className="ops-table">
          <thead>
            <tr>
              <th>Ürün</th>
              <th className="num">Toplam miktar</th>
              <th className="num">Sipariş sayısı</th>
              <th className="chk">Kalite</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => [
              <tr key={`c-${g.categoryId ?? 'other'}`}>
                <td colSpan={4} className="ops-cat">
                  {g.emoji ? `${g.emoji} ` : ''}
                  {g.name}
                </td>
              </tr>,
              ...g.products.map((p) => (
                <tr key={`p-${p.productId ?? p.name}-${p.unit}`}>
                  <td>{p.name}</td>
                  <td className="num">
                    <b>{fmtQty(p.totalQty)}</b> {p.unit}
                  </td>
                  <td className="num">{p.orderCount}</td>
                  <td className="chk">
                    <span className="ops-box" />
                  </td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      )}

      {data.orders.length > 0 && (
        <>
          <h2>Siparişler</h2>
          <table className="ops-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Müşteri</th>
                <th>Mahalle</th>
                <th>Ödeme</th>
                <th>Kurye</th>
                <th className="num">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/yonetim/siparis/${o.id}`}>{o.orderNumber}</Link>
                  </td>
                  <td>{o.customerName}</td>
                  <td>{o.neighborhood}</td>
                  <td>{o.paymentMethod === 'cash' ? 'Nakit' : 'Kart'}</td>
                  <td>{o.courierName ?? '—'}</td>
                  <td className="num">{formatTL(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
