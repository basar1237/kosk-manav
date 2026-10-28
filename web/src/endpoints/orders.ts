import type { Endpoint, Payload, PayloadRequest, Where } from 'payload'

import { isAdmin, isCourier, isCustomer } from '../access'
import { getSettings, toPricingSettings } from '../lib/settings'
import { ORDER_FLOW, PAYMENT_METHODS, type OrderStatus, type Unit } from '../shared/constants'
import { computeQuote, type PricingCoupon, type PricingLine } from '../shared/pricing'

type CartItemInput = { productId: string | number; quantity: number }

const json = (data: unknown, status = 200) => Response.json(data, { status })
const phoneDigits = (p: string) => p.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '')

async function readBody<T>(req: PayloadRequest): Promise<T> {
  try {
    return ((await req.json?.()) ?? {}) as T
  } catch {
    return {} as T
  }
}

// Sepetteki ürünleri DB'den okuyup fiyatı SUNUCUDA belirler (istemciye güvenilmez)
async function buildLines(payload: Payload, items: CartItemInput[]) {
  const clean = (items ?? []).filter((i) => i && i.productId && Number(i.quantity) > 0).slice(0, 100)
  if (!clean.length) return { lines: [] as PricingLine[], errors: ['Sepet boş'] }
  const { docs } = await payload.find({
    collection: 'products',
    where: { id: { in: clean.map((i) => i.productId) } },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  const errors: string[] = []
  const lines: PricingLine[] = []
  for (const item of clean) {
    const p = docs.find((d) => String(d.id) === String(item.productId))
    if (!p || !p.active) {
      errors.push('Sepetteki bir ürün artık satışta değil')
      continue
    }
    if (!p.inStock) {
      errors.push(`${p.name} şu an stokta yok`)
      continue
    }
    lines.push({
      productId: p.id,
      name: p.name,
      unit: p.unit as Unit,
      unitPrice: p.price,
      quantity: Math.round(Number(item.quantity) * 100) / 100,
      weightPerUnitKg: p.weightPerUnitKg,
      bulkTiers: (p.bulkTiers ?? []).map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice })),
    })
  }
  return { lines, errors }
}

async function resolveCoupon(
  payload: Payload,
  code: string | undefined,
  ctx: { userId?: string | number; phone?: string },
): Promise<{ coupon: PricingCoupon | null; couponError?: string; couponId?: string | number }> {
  if (!code?.trim()) return { coupon: null }
  const { docs } = await payload.find({
    collection: 'coupons',
    where: { code: { equals: code.toUpperCase().trim() }, active: { equals: true } },
    limit: 1,
    overrideAccess: true,
  })
  const c = docs[0]
  if (!c) return { coupon: null, couponError: 'Kupon kodu geçersiz' }
  if (c.validUntil && new Date(c.validUntil) < new Date()) return { coupon: null, couponError: 'Kuponun süresi dolmuş' }
  if (c.usageLimit && (c.usedCount ?? 0) >= c.usageLimit) return { coupon: null, couponError: 'Kupon kullanım limiti doldu' }
  if (c.firstOrderOnly) {
    const or: Where[] = []
    if (ctx.userId) or.push({ customer: { equals: ctx.userId } })
    // Siparişte telefon '05xxxxxxxxx' biçiminde saklanır
    if (ctx.phone) or.push({ phone: { equals: `0${phoneDigits(ctx.phone)}` } })
    if (or.length) {
      const prev = await payload.count({ collection: 'orders', where: { or, status: { not_equals: 'cancelled' } }, overrideAccess: true })
      if (prev.totalDocs > 0) return { coupon: null, couponError: 'Bu kupon sadece ilk siparişte geçerli' }
    }
  }
  return {
    coupon: { code: c.code, type: c.type, value: c.value, minCartTotal: c.minCartTotal },
    couponId: c.id,
  }
}

const userDiscount = (req: PayloadRequest) => (isCustomer(req) ? Number((req.user as { discountPercent?: number }).discountPercent ?? 0) : 0)

/** POST /api/orders/quote — sepet önizleme (web + mobil) */
export const quoteEndpoint: Endpoint = {
  path: '/quote',
  method: 'post',
  handler: async (req) => {
    const body = await readBody<{ items: CartItemInput[]; couponCode?: string; forceCar?: boolean; phone?: string }>(req)
    const { lines, errors } = await buildLines(req.payload, body.items)
    const settings = await getSettings(req.payload)
    const { coupon, couponError } = await resolveCoupon(req.payload, body.couponCode, { userId: isCustomer(req) ? req.user!.id : undefined, phone: body.phone })
    const quote = computeQuote(lines, toPricingSettings(settings), { coupon, userDiscountPercent: userDiscount(req), forceCar: body.forceCar })
    return json({ quote, errors, couponError: couponError ?? null, couponApplied: quote.discountSource === 'coupon' })
  },
}

const TRACK_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode = (n: number) => Array.from({ length: n }, () => TRACK_ALPHABET[Math.floor(Math.random() * TRACK_ALPHABET.length)]).join('')

/** POST /api/orders/checkout — siparişi oluşturur, bildirimleri tetikler */
export const checkoutEndpoint: Endpoint = {
  path: '/checkout',
  method: 'post',
  handler: async (req) => {
    const body = await readBody<{
      items: CartItemInput[]
      couponCode?: string
      forceCar?: boolean
      customerName: string
      phone: string
      email?: string
      neighborhood: string
      address: string
      directions?: string
      note?: string
      paymentMethod: keyof typeof PAYMENT_METHODS
      source?: 'web' | 'app'
    }>(req)
    const { payload } = req

    const settings = await getSettings(payload)
    if (settings.acceptingOrders === false) return json({ error: 'Şu an sipariş alamıyoruz, lütfen daha sonra tekrar deneyin.' }, 400)

    // Doğrulama
    const fieldErrors: Record<string, string> = {}
    if (!body.customerName?.trim()) fieldErrors.customerName = 'Ad soyad gerekli'
    if (phoneDigits(body.phone ?? '').length !== 10) fieldErrors.phone = 'Geçerli bir cep telefonu girin (5xx xxx xx xx)'
    if (!body.neighborhood?.trim()) fieldErrors.neighborhood = 'Mahalle seçin'
    if (!body.address?.trim() || body.address.trim().length < 10) fieldErrors.address = 'Açık adresi detaylı yazın'
    if (!body.paymentMethod || !(body.paymentMethod in PAYMENT_METHODS)) fieldErrors.paymentMethod = 'Ödeme yöntemi seçin'
    const allowed = (settings.neighborhoods ?? []).map((n) => n.name)
    if (allowed.length && body.neighborhood && !allowed.includes(body.neighborhood)) fieldErrors.neighborhood = 'Bu mahalleye henüz teslimat yapmıyoruz'
    if (Object.keys(fieldErrors).length) return json({ error: 'Lütfen bilgileri kontrol edin', fieldErrors }, 400)

    const { lines, errors } = await buildLines(payload, body.items)
    if (errors.length || !lines.length) return json({ error: errors[0] ?? 'Sepet boş' }, 400)

    const phone = phoneDigits(body.phone)
    const { coupon, couponError, couponId } = await resolveCoupon(payload, body.couponCode, { userId: isCustomer(req) ? req.user!.id : undefined, phone })
    if (couponError) return json({ error: couponError }, 400)

    const quote = computeQuote(lines, toPricingSettings(settings), { coupon, userDiscountPercent: userDiscount(req), forceCar: body.forceCar })
    if (quote.belowMinimum) return json({ error: `Minimum sipariş tutarı ${quote.minOrderAmount} ₺` }, 400)

    const now = new Date()
    const ymd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const order = await payload.create({
      collection: 'orders',
      overrideAccess: true,
      data: {
        orderNumber: `KM${ymd}-${Math.floor(1000 + Math.random() * 9000)}`,
        trackingCode: randomCode(8),
        status: 'pending',
        customer: isCustomer(req) ? (req.user!.id as number) : undefined,
        customerName: body.customerName.trim(),
        phone: `0${phone}`,
        email: body.email?.trim() || undefined,
        neighborhood: body.neighborhood,
        address: body.address.trim(),
        directions: body.directions?.trim(),
        note: body.note?.trim(),
        items: quote.lines.map((l) => ({
          product: l.productId as number,
          name: l.name,
          unit: l.unit,
          quantity: l.quantity,
          unitPrice: l.effectiveUnitPrice,
          lineTotal: l.lineTotal,
          bulkApplied: l.bulkApplied,
        })),
        subtotal: quote.subtotal,
        discount: quote.discount,
        discountLabel: quote.discountLabel,
        couponCode: quote.discountSource === 'coupon' ? coupon?.code : undefined,
        deliveryFee: quote.deliveryFee,
        total: quote.total,
        totalWeightKg: quote.totalWeightKg,
        deliveryVehicle: quote.vehicle,
        paymentMethod: body.paymentMethod,
        source: body.source === 'app' ? 'app' : 'web',
      },
    })

    if (couponId && quote.discountSource === 'coupon') {
      const c = await payload.findByID({ collection: 'coupons', id: couponId, overrideAccess: true })
      await payload.update({ collection: 'coupons', id: couponId, data: { usedCount: (c.usedCount ?? 0) + 1 }, overrideAccess: true })
    }

    return json({ orderNumber: order.orderNumber, trackingCode: order.trackingCode, total: order.total, id: order.id }, 201)
  },
}

/** GET /api/orders/track/:code — herkese açık takip (adres/telefon döndürmez) */
export const trackEndpoint: Endpoint = {
  path: '/track/:code',
  method: 'get',
  handler: async (req) => {
    const code = String(req.routeParams?.code ?? '').toUpperCase()
    const { docs } = await req.payload.find({
      collection: 'orders',
      where: { or: [{ trackingCode: { equals: code } }, { orderNumber: { equals: code } }] },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    const o = docs[0]
    if (!o) return json({ error: 'Sipariş bulunamadı' }, 404)
    const settings = await getSettings(req.payload)
    const courier = o.courier && typeof o.courier === 'object' ? o.courier : null
    const showCourier = courier && o.status === 'on_the_way'
    return json({
      orderNumber: o.orderNumber,
      trackingCode: o.trackingCode,
      status: o.status,
      statusHistory: o.statusHistory,
      deliveryVehicle: o.deliveryVehicle,
      neighborhood: o.neighborhood,
      total: o.total,
      paymentMethod: o.paymentMethod,
      itemCount: o.items?.length ?? 0,
      createdAt: o.createdAt,
      deliveredAt: o.deliveredAt,
      estimatedMinutes: settings.avgDeliveryMinutes ?? 40,
      store: { lat: settings.storeLat, lng: settings.storeLng, name: settings.storeName },
      courier: courier
        ? {
            name: courier.name?.split(' ')[0],
            vehicle: courier.vehicle,
            phone: showCourier ? courier.phone : null,
            location: showCourier && courier.lastLocation?.lat ? courier.lastLocation : null,
          }
        : null,
    })
  },
}

/** POST /api/orders/courier-update — kurye sipariş durumunu ilerletir */
export const courierUpdateEndpoint: Endpoint = {
  path: '/courier-update',
  method: 'post',
  handler: async (req) => {
    if (!isCourier(req) && !isAdmin(req)) return json({ error: 'Yetkisiz' }, 401)
    const body = await readBody<{ orderId: string | number; status: OrderStatus }>(req)
    const allowedForCourier: OrderStatus[] = ['on_the_way', 'delivered']
    if (!ORDER_FLOW.includes(body.status) || (!isAdmin(req) && !allowedForCourier.includes(body.status))) {
      return json({ error: 'Geçersiz durum' }, 400)
    }
    const order = await req.payload.findByID({ collection: 'orders', id: body.orderId, depth: 0, overrideAccess: true }).catch(() => null)
    if (!order) return json({ error: 'Sipariş bulunamadı' }, 404)
    if (!isAdmin(req) && String(order.courier) !== String(req.user!.id)) return json({ error: 'Bu sipariş size atanmamış' }, 403)
    const updated = await req.payload.update({ collection: 'orders', id: order.id, data: { status: body.status }, overrideAccess: true })
    return json({ ok: true, status: updated.status })
  },
}
