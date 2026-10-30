import type { Payload, PayloadRequest, Where } from 'payload'

import type { Courier, Order } from '../payload-types'

const ACTIVE: Order['status'][] = ['pending', 'confirmed', 'preparing', 'on_the_way']

// Kuşbakışı mesafe (km)
export const distanceKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

/**
 * Otomatik kurye seçimi:
 *  1) Sadece çevrimiçi kuryeler
 *  2) Araç uyumu: "araçla" siparişe sadece araçlı kurye; motor siparişine önce motorlu, yoksa araçlı
 *  3) Elinde en az aktif sipariş olan, eşitse dükkâna en yakın olan
 */
export async function pickCourier(payload: Payload, vehicle: Order['deliveryVehicle'], req?: PayloadRequest): Promise<Courier | null> {
  const { docs: online } = await payload.find({ collection: 'couriers', where: { isOnline: { equals: true } }, limit: 100, depth: 0, overrideAccess: true, req })
  if (!online.length) return null

  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  const store = { lat: settings.storeLat ?? 37.0742, lng: settings.storeLng ?? 36.2478 }

  const withLoad = await Promise.all(
    online.map(async (c) => {
      const { totalDocs } = await payload.count({ collection: 'orders', where: { courier: { equals: c.id }, status: { in: ACTIVE } }, overrideAccess: true, req })
      const loc = c.lastLocation?.lat != null && c.lastLocation?.lng != null ? { lat: c.lastLocation.lat, lng: c.lastLocation.lng } : null
      return { c, load: totalDocs, dist: loc ? distanceKm(store, loc) : 999 }
    }),
  )

  const byBest = (a: (typeof withLoad)[number], b: (typeof withLoad)[number]) => a.load - b.load || a.dist - b.dist
  if (vehicle === 'car') return withLoad.filter((x) => x.c.vehicle === 'car').sort(byBest)[0]?.c ?? null
  return (withLoad.filter((x) => x.c.vehicle !== 'car').sort(byBest)[0] ?? withLoad.sort(byBest)[0])?.c ?? null
}

/** Kurye çevrimiçi olunca, bekleyen (kuryesiz) uygun siparişleri ona verir */
export async function assignWaitingOrders(payload: Payload, courier: Courier, req?: PayloadRequest) {
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  if (settings.autoAssignCourier === false) return 0
  const where: Where = {
    and: [
      { courier: { exists: false } },
      { status: { in: ['pending', 'confirmed', 'preparing'] } },
      ...(courier.vehicle === 'car' ? [] : [{ deliveryVehicle: { not_equals: 'car' } }]),
    ] as Where[],
  }
  const { docs } = await payload.find({ collection: 'orders', where, sort: 'createdAt', limit: 3, depth: 0, overrideAccess: true, req })
  for (const o of docs) {
    await payload.update({ collection: 'orders', id: o.id, data: { courier: courier.id }, overrideAccess: true, req, context: { autoAssigned: true } })
  }
  return docs.length
}
