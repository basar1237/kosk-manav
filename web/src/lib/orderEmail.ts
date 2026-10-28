import { DELIVERY_VEHICLES, ORDER_STATUSES, PAYMENT_METHODS } from '../shared/constants'
import { formatTL } from '../shared/pricing'
import { emailLayout } from './notify'

type OrderLike = {
  orderNumber: string
  trackingCode: string
  status: string
  customerName: string
  phone: string
  neighborhood: string
  address: string
  directions?: string | null
  note?: string | null
  paymentMethod: string
  deliveryVehicle?: string | null
  subtotal: number
  discount?: number | null
  discountLabel?: string | null
  deliveryFee?: number | null
  total: number
  items?: { name: string; quantity: number; unit: string; unitPrice: number; lineTotal: number }[] | null
}

const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

export function orderEmailHtml(o: OrderLike, kind: 'admin' | 'customer' | 'status') {
  const rows = (o.items ?? [])
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${i.name}</td><td style="text-align:center">${i.quantity} ${i.unit}</td><td style="text-align:right">${formatTL(i.lineTotal)}</td></tr>`,
    )
    .join('')
  const trackUrl = `${siteUrl()}/siparis-takip/${o.trackingCode}`
  const status = ORDER_STATUSES[o.status as keyof typeof ORDER_STATUSES] ?? o.status
  const head =
    kind === 'admin'
      ? `<p style="font-size:16px"><b>Yeni sipariş geldi!</b> Hazırlamaya başlayabilirsiniz.</p>
         <p><a href="${siteUrl()}/admin/collections/orders" style="background:#2f9e44;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Panelde aç</a></p>`
      : kind === 'customer'
        ? `<p>Merhaba ${o.customerName}, siparişiniz bize ulaştı. Teşekkür ederiz! 🍅</p>`
        : `<p>Merhaba ${o.customerName}, siparişinizin durumu güncellendi: <b>${status}</b></p>`

  return emailLayout(`Sipariş ${o.orderNumber}`, `
    ${head}
    <table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #e3ece6;margin-top:12px">${rows}</table>
    <table style="width:100%;font-size:14px;margin-top:12px;border-top:1px solid #e3ece6">
      <tr><td>Ara toplam</td><td style="text-align:right">${formatTL(o.subtotal)}</td></tr>
      ${o.discount ? `<tr><td>İndirim (${o.discountLabel ?? ''})</td><td style="text-align:right;color:#2f9e44">-${formatTL(o.discount)}</td></tr>` : ''}
      <tr><td>Teslimat</td><td style="text-align:right">${o.deliveryFee ? formatTL(o.deliveryFee) : 'Ücretsiz'}</td></tr>
      <tr><td style="font-weight:800;font-size:16px">Toplam</td><td style="text-align:right;font-weight:800;font-size:16px">${formatTL(o.total)}</td></tr>
    </table>
    <div style="background:#e9f7ef;border-radius:12px;padding:12px 16px;margin-top:16px;font-size:14px">
      <b>Ödeme:</b> ${PAYMENT_METHODS[o.paymentMethod as keyof typeof PAYMENT_METHODS] ?? o.paymentMethod}<br/>
      <b>Teslimat:</b> ${DELIVERY_VEHICLES[(o.deliveryVehicle ?? 'motor') as keyof typeof DELIVERY_VEHICLES]}<br/>
      <b>Adres:</b> ${o.neighborhood} Mah. ${o.address}${o.directions ? ` (${o.directions})` : ''}<br/>
      <b>Telefon:</b> ${o.phone}
      ${o.note ? `<br/><b>Not:</b> ${o.note}` : ''}
    </div>
    <p style="margin-top:20px"><a href="${trackUrl}" style="background:#2f7d4c;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700">📍 Siparişi / Kuryeyi Takip Et</a></p>
  `)
}
