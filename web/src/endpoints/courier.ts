import type { Endpoint, Payload } from 'payload'

import { isAdmin, isCourier } from '../access'
import { assignWaitingOrders, distanceKm } from '../lib/assignCourier'
import { emailLayout, escapeHtml, notifyCustomer, sendSms } from '../lib/notify'

// Kurye teslimat adresine bu mesafeden yakına girdiğinde müşteriye bir kez haber verilir
const NEAR_KM = 0.5
const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

type Loc = { lat?: number | null; lng?: number | null } | null | undefined
const toPoint = (l: Loc) => (l?.lat != null && l?.lng != null ? { lat: l.lat, lng: l.lng } : null)

/** Yoldaki siparişlerde kurye yakın eşiği yeni geçtiyse müşteriye e-posta + SMS (eşik geçişi → tekrar etmez, ek alan gerekmez) */
async function notifyNearby(payload: Payload, courierId: number | string, prev: Loc, next: { lat: number; lng: number }) {
  const { docs } = await payload.find({
    collection: 'orders',
    where: { courier: { equals: courierId }, status: { equals: 'on_the_way' } },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  })
  const from = toPoint(prev)
  for (const o of docs) {
    const dest = toPoint(o)
    if (!dest) continue
    const wasFar = !from || distanceKm(from, dest) > NEAR_KM
    if (!wasFar || distanceKm(next, dest) > NEAR_KM) continue
    const trackUrl = `${siteUrl()}/siparis-takip/${o.trackingCode}`
    await notifyCustomer(
      payload,
      o.email,
      `Kuryeniz yaklaştı — ${o.orderNumber}`,
      emailLayout(
        'Kuryeniz kapınıza yaklaştı 🛵',
        `<p>Merhaba ${escapeHtml(o.customerName ?? '')}, siparişiniz birkaç dakika içinde kapınızda olacak.</p>
        <p><a href="${trackUrl}" style="display:inline-block;background:#1f7f39;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Kuryeyi canlı izle</a></p>`,
      ),
    )
    await sendSms(o.phone, `Köşk Manav: Kuryeniz yaklaştı, birkaç dakika içinde kapınızda. ${trackUrl}`)
  }
}

/** POST /api/couriers/location — kurye (mobil uygulama veya /kurye web paneli) konumunu gönderir */
export const courierLocationEndpoint: Endpoint = {
  path: '/location',
  method: 'post',
  handler: async (req) => {
    if (!isCourier(req) && !isAdmin(req)) return Response.json({ error: 'Yetkisiz' }, { status: 401 })
    let body: { lat?: number; lng?: number; heading?: number; online?: boolean; courierId?: number | string } = {}
    try {
      body = (await req.json?.()) ?? {}
    } catch {}
    // Kurye kendi kaydını günceller. Admin (users) kendi id'siyle bir kurye kaydını ezmesin → hedef kurye açıkça verilmeli
    let target = req.user as { id: number | string; isOnline?: boolean | null; lastLocation?: Loc }
    if (!isCourier(req)) {
      if (body.courierId == null || String(body.courierId).trim() === '') return Response.json({ error: 'courierId gerekli' }, { status: 400 })
      const c = await req.payload.findByID({ collection: 'couriers', id: body.courierId, depth: 0, overrideAccess: true }).catch(() => null)
      if (!c) return Response.json({ error: 'Kurye bulunamadı' }, { status: 404 })
      target = c
    }
    const lat = Number(body.lat)
    const lng = Number(body.lng)
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    const wasOnline = Boolean(target.isOnline)
    const updated = await req.payload.update({
      collection: 'couriers',
      id: target.id,
      overrideAccess: true,
      data: {
        isOnline: body.online ?? true,
        ...(hasCoords
          ? { lastLocation: { lat, lng, heading: Number(body.heading) || null, updatedAt: new Date().toISOString() } }
          : {}),
      },
    })
    if (hasCoords) {
      try {
        await notifyNearby(req.payload, target.id, target.lastLocation, { lat, lng })
      } catch (err) {
        req.payload.logger.error({ err }, '[courier] yaklaşma bildirimi gönderilemedi')
      }
    }
    // Kurye yeni çevrimiçi olduysa bekleyen kuryesiz siparişleri ona ver
    let assigned = 0
    if (!wasOnline && updated.isOnline) assigned = await assignWaitingOrders(req.payload, updated)
    return Response.json({ ok: true, assigned })
  },
}
