import { DELIVERY_VEHICLES, ORDER_STATUSES, PAYMENT_METHODS, SUBSTITUTION_PREFS, WEIGHED_TOLERANCE_PERCENT } from '../shared/constants'
import { formatTL } from '../shared/pricing'
import { escapeHtml, emailLayout } from './notify'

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
  finalTotal?: number | null
  substitutionPref?: string | null
  deliveryType?: string | null
  slotDate?: string | null
  slotLabel?: string | null
  cashChangeFor?: number | null
  contactless?: boolean | null
  dontRingBell?: boolean | null
  lat?: number | null
  lng?: number | null
  items?:
    | {
        name: string
        quantity: number
        unit: string
        unitPrice: number
        lineTotal: number
        isWeighed?: boolean | null
        deliveredQty?: number | null
        removed?: boolean | null
      }[]
    | null
}

const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

const chip = (text: string, bg = '#eef7ee', color = '#17612c') =>
  `<span style="display:inline-block;background:${bg};color:${color};border-radius:999px;padding:3px 10px;margin:0 6px 6px 0;font-size:12px;font-weight:700">${text}</span>`

/** "2026-10-29" + "18:00-21:00" → "29.10 18:00–21:00" */
export function slotText(o: Pick<OrderLike, 'deliveryType' | 'slotDate' | 'slotLabel'>) {
  if (o.deliveryType !== 'scheduled' || !o.slotLabel) return 'Hemen'
  const ymd = (o.slotDate ?? '').slice(0, 10)
  const [, m, d] = ymd.split('-')
  return `${d && m ? `${d}.${m} ` : ''}${o.slotLabel.replace('-', '–')}`
}

export function orderEmailHtml(o: OrderLike, kind: 'admin' | 'customer' | 'status') {
  const rows = (o.items ?? [])
    .map((i) => {
      const qty = i.deliveredQty != null && i.deliveredQty !== i.quantity ? `<s style="color:#999">${i.quantity}</s> ${i.deliveredQty}` : `${i.quantity}`
      const name = `${escapeHtml(i.name)}${i.isWeighed ? ' <span style="color:#8a6a2a;font-size:11px">(tartılı)</span>' : ''}`
      return i.removed
        ? `<tr style="color:#999"><td style="padding:6px 0"><s>${name}</s></td><td style="text-align:center">çıkarıldı</td><td style="text-align:right">—</td></tr>`
        : `<tr><td style="padding:6px 0">${name}</td><td style="text-align:center">${qty} ${i.unit}</td><td style="text-align:right">${formatTL(i.lineTotal)}</td></tr>`
    })
    .join('')
  const trackUrl = `${siteUrl()}/siparis-takip/${o.trackingCode}`
  const status = ORDER_STATUSES[o.status as keyof typeof ORDER_STATUSES] ?? o.status
  const hasWeighed = (o.items ?? []).some((i) => i.isWeighed)
  const finalDiffers = o.finalTotal != null && o.finalTotal !== o.total
  const head =
    kind === 'admin'
      ? `<p style="font-size:16px"><b>Yeni sipariş geldi!</b> Hazırlamaya başlayabilirsiniz.</p>
         <p><a href="${siteUrl()}/admin/collections/orders" style="background:#2f9e44;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Panelde aç</a></p>`
      : kind === 'customer'
        ? `<p>Merhaba ${escapeHtml(o.customerName)}, siparişiniz bize ulaştı. Teşekkür ederiz! 🍅</p>`
        : `<p>Merhaba ${escapeHtml(o.customerName)}, siparişinizin durumu güncellendi: <b>${status}</b></p>`

  const isCash = o.paymentMethod === 'cash'
  const chips = [
    chip(`🕒 ${slotText(o)}`),
    o.substitutionPref ? chip(`Ürün yoksa: ${SUBSTITUTION_PREFS[o.substitutionPref as keyof typeof SUBSTITUTION_PREFS] ?? o.substitutionPref}`) : '',
    o.contactless ? chip('🤲 Temassız teslimat', '#fff4e0', '#8a5200') : '',
    o.dontRingBell ? chip('🔕 Zili çalmayın', '#fff4e0', '#8a5200') : '',
    isCash && o.cashChangeFor ? chip(`💵 ${formatTL(o.cashChangeFor)} üstü getirilecek`, '#fff4e0', '#8a5200') : '',
  ].join('')
  const mapLink =
    kind === 'admin' && o.lat != null && o.lng != null
      ? `<br/><a href="https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}" style="color:#2f9e44">📍 Haritada konum</a>`
      : ''

  return emailLayout(`Sipariş ${o.orderNumber}`, `
    ${head}
    <div style="margin-top:8px">${chips}</div>
    <table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #e3ece6;margin-top:12px">${rows}</table>
    <table style="width:100%;font-size:14px;margin-top:12px;border-top:1px solid #e3ece6">
      <tr><td>Ara toplam</td><td style="text-align:right">${formatTL(o.subtotal)}</td></tr>
      ${o.discount ? `<tr><td>İndirim (${escapeHtml(o.discountLabel ?? '')})</td><td style="text-align:right;color:#2f9e44">-${formatTL(o.discount)}</td></tr>` : ''}
      <tr><td>Teslimat</td><td style="text-align:right">${o.deliveryFee ? formatTL(o.deliveryFee) : 'Ücretsiz'}</td></tr>
      <tr><td style="font-weight:800;font-size:16px">${hasWeighed ? 'Tahmini toplam' : 'Toplam'}</td><td style="text-align:right;font-weight:800;font-size:16px">${finalDiffers ? `<s style="color:#999;font-weight:400">${formatTL(o.total)}</s>` : formatTL(o.total)}</td></tr>
      ${finalDiffers ? `<tr><td style="font-weight:800;font-size:16px">Kesin tutar</td><td style="text-align:right;font-weight:800;font-size:16px;color:#1f7f39">${formatTL(o.finalTotal!)}</td></tr>` : ''}
    </table>
    ${hasWeighed && !finalDiffers ? `<p style="font-size:12px;color:#5c7066;margin:6px 0 0">Tartılı ürünlerde tutar kapıda ±%${WEIGHED_TOLERANCE_PERCENT} değişebilir.</p>` : ''}
    <div style="background:#edfaf0;border-radius:12px;padding:12px 16px;margin-top:16px;font-size:14px">
      <b>Ödeme:</b> ${PAYMENT_METHODS[o.paymentMethod as keyof typeof PAYMENT_METHODS] ?? o.paymentMethod}<br/>
      <b>Teslimat:</b> ${DELIVERY_VEHICLES[(o.deliveryVehicle ?? 'motor') as keyof typeof DELIVERY_VEHICLES]} • ${slotText(o)}<br/>
      <b>Adres:</b> ${escapeHtml(o.neighborhood)} Mah. ${escapeHtml(o.address)}${o.directions ? ` (${escapeHtml(o.directions)})` : ''}${mapLink}<br/>
      <b>Telefon:</b> ${escapeHtml(o.phone)}
      ${o.note ? `<br/><b>Not:</b> ${escapeHtml(o.note)}` : ''}
    </div>
    <p style="margin-top:20px"><a href="${trackUrl}" style="background:#1f7f39;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700">📍 Siparişi / Kuryeyi Takip Et</a></p>
  `)
}
