import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { LogoMark } from '@/components/Logo'
import { orderGrandTotal } from '@/lib/picking'
import { DELIVERY_VEHICLES, ORDER_STATUSES, PAYMENT_METHODS } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'

import { requireAdmin } from '../../auth'
import { OpsStyles } from '../../OpsStyles'
import { PrintButton } from '../../PrintButton'

export const metadata: Metadata = { title: 'Sipariş Fişi', robots: { index: false, follow: false } }

const fmtQty = (n: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(n)
const fmtDateTime = (d: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' }).format(new Date(d))
const fmtDate = (d: unknown) => {
  const s = String(d)
  const t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00Z` : s)
  return Number.isNaN(t) ? s : new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: 'Europe/Istanbul' }).format(new Date(t))
}

// Diğer ekiplerin ekleyeceği alanlar için okunur etiketler (değer bilinmiyorsa olduğu gibi yazılır)
const SUBSTITUTION: Record<string, string> = {
  call: 'Beni arayın',
  similar: 'Benzer ürünle değiştirin',
  remove: 'Ürünü çıkarın',
  none: 'Değiştirmeyin',
}
const DELIVERY_TYPE: Record<string, string> = { asap: 'Hemen', express: 'Hızlı teslimat', scheduled: 'Randevulu', slot: 'Randevulu' }

const receiptCss = `
.ops-receipt { max-width: 560px; }
.ops-receipt .ops-table { font-size: 15px; }
.ops-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 8px; }
.ops-kv { display: grid; grid-template-columns: 130px 1fr; gap: 3px 10px; font-size: 15px; margin: 8px 0; }
.ops-kv dt { color: #555; font-weight: 600; }
.ops-kv dd { margin: 0; }
.ops-totals { margin-left: auto; width: 260px; font-size: 15px; margin-top: 8px; }
.ops-totals div { display: flex; justify-content: space-between; padding: 2px 0; }
.ops-totals .grand { border-top: 2px solid #111; font-size: 19px; font-weight: 800; padding-top: 4px; margin-top: 4px; }
@media print { @page { size: A5; margin: 8mm; } .ops-receipt { max-width: none; } }
`

export default async function OrderReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { payload } = await requireAdmin(`/yonetim/siparis/${id}`)
  if (!/^\d+$/.test(id)) notFound()
  const order = await payload.findByID({ collection: 'orders', id, depth: 1, overrideAccess: true }).catch(() => null)
  if (!order) notFound()

  const courier = order.courier && typeof order.courier === 'object' ? order.courier : null
  const grand = orderGrandTotal(order)
  const slot = [order.slotDate ? fmtDate(order.slotDate) : null, order.slotLabel].filter(Boolean).join(' • ')

  return (
    <div className="ops-wrap ops-receipt">
      <OpsStyles page={receiptCss} />
      <div className="ops-bar ops-noprint">
        <Link href="/yonetim" className="ops-btn ops-ghost">
          ← Operasyon
        </Link>
        <Link href={`/admin/collections/orders/${order.id}`} className="ops-btn ops-ghost">
          Panelde aç
        </Link>
        <PrintButton />
      </div>

      <div className="ops-head">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <LogoMark size={40} />
          <b style={{ fontSize: 20 }}>Köşk Manav</b>
        </span>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{order.orderNumber}</div>
          <div className="ops-muted">{fmtDateTime(order.createdAt)}</div>
        </div>
      </div>

      <h1 style={{ fontSize: 22 }}>Sipariş Fişi</h1>

      <dl className="ops-kv">
        <dt>Durum</dt>
        <dd>{ORDER_STATUSES[order.status]}</dd>
        <dt>Müşteri</dt>
        <dd>
          <b>{order.customerName}</b>
        </dd>
        <dt>Telefon</dt>
        <dd>{order.phone}</dd>
        <dt>Adres</dt>
        <dd>
          <b>{order.neighborhood} Mah.</b> {order.address}
        </dd>
        {order.directions && (
          <>
            <dt>Tarif</dt>
            <dd>{order.directions}</dd>
          </>
        )}
        {order.note && (
          <>
            <dt>Not</dt>
            <dd>
              <b>{order.note}</b>
            </dd>
          </>
        )}
        <dt>Ödeme</dt>
        <dd>
          <b>{PAYMENT_METHODS[order.paymentMethod]}</b>
          {order.cashChangeFor ? ` — bozuk para: ${typeof order.cashChangeFor === 'number' ? formatTL(order.cashChangeFor) : order.cashChangeFor}` : ''}
        </dd>
        <dt>Teslimat</dt>
        <dd>
          {order.deliveryVehicle ? DELIVERY_VEHICLES[order.deliveryVehicle] : '—'}
          {order.deliveryType ? ` • ${DELIVERY_TYPE[order.deliveryType] ?? order.deliveryType}` : ''}
          {slot ? ` • ${slot}` : ''}
          {order.totalWeightKg ? ` • ${fmtQty(order.totalWeightKg)} kg` : ''}
        </dd>
        {courier && (
          <>
            <dt>Kurye</dt>
            <dd>{courier.name}</dd>
          </>
        )}
        {order.substitutionPref && (
          <>
            <dt>Ürün yoksa</dt>
            <dd>{SUBSTITUTION[order.substitutionPref] ?? order.substitutionPref}</dd>
          </>
        )}
      </dl>

      <table className="ops-table">
        <thead>
          <tr>
            <th className="chk">✓</th>
            <th>Ürün</th>
            <th className="num">Miktar</th>
            <th className="num">Fiyat</th>
            <th className="num">Tutar</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i, idx) => (
            <tr key={i.id ?? idx}>
              <td className="chk">
                <span className="ops-box" />
              </td>
              <td>{i.name}</td>
              <td className="num">
                <b>{fmtQty(i.quantity)}</b> {i.unit}
              </td>
              <td className="num">{formatTL(i.unitPrice)}</td>
              <td className="num">{formatTL(i.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ops-totals">
        <div>
          <span>Ara toplam</span>
          <span>{formatTL(order.subtotal)}</span>
        </div>
        {order.discount ? (
          <div>
            <span>İndirim{order.discountLabel ? ` (${order.discountLabel})` : ''}</span>
            <span>-{formatTL(order.discount)}</span>
          </div>
        ) : null}
        <div>
          <span>Teslimat</span>
          <span>{order.deliveryFee ? formatTL(order.deliveryFee) : 'Ücretsiz'}</span>
        </div>
        {grand !== order.total && (
          <div>
            <span>Sipariş toplamı</span>
            <span>{formatTL(order.total)}</span>
          </div>
        )}
        <div className="grand">
          <span>{grand !== order.total ? 'Kesin toplam' : 'TOPLAM'}</span>
          <span>{formatTL(grand)}</span>
        </div>
      </div>

      <p className="ops-muted" style={{ marginTop: 16 }}>
        Takip kodu: <b>{order.trackingCode}</b> • koskmanav.com/siparis-takip
      </p>
    </div>
  )
}
