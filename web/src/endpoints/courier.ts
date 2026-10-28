import type { Endpoint } from 'payload'

import { isAdmin, isCourier } from '../access'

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
    await req.payload.update({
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
    return Response.json({ ok: true })
  },
}
