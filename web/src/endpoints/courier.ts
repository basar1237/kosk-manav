import type { Endpoint } from 'payload'

import { isAdmin, isCourier } from '../access'
import { assignWaitingOrders } from '../lib/assignCourier'

/** POST /api/couriers/location — kurye (mobil uygulama veya /kurye web paneli) konumunu gönderir */
export const courierLocationEndpoint: Endpoint = {
  path: '/location',
  method: 'post',
  handler: async (req) => {
    if (!isCourier(req) && !isAdmin(req)) return Response.json({ error: 'Yetkisiz' }, { status: 401 })
    let body: { lat?: number; lng?: number; heading?: number; online?: boolean } = {}
    try {
      body = (await req.json?.()) ?? {}
    } catch {}
    const lat = Number(body.lat)
    const lng = Number(body.lng)
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    const wasOnline = Boolean((req.user as { isOnline?: boolean }).isOnline)
    const updated = await req.payload.update({
      collection: 'couriers',
      id: req.user!.id,
      overrideAccess: true,
      data: {
        isOnline: body.online ?? true,
        ...(hasCoords
          ? { lastLocation: { lat, lng, heading: Number(body.heading) || null, updatedAt: new Date().toISOString() } }
          : {}),
      },
    })
    // Kurye yeni çevrimiçi olduysa bekleyen kuryesiz siparişleri ona ver
    let assigned = 0
    if (isCourier(req) && !wasOnline && updated.isOnline) assigned = await assignWaitingOrders(req.payload, updated)
    return Response.json({ ok: true, assigned })
  },
}
