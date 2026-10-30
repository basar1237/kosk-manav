import type { Endpoint, Payload, PayloadRequest, Where } from 'payload'

import { isAdmin, isCourier, isCustomer } from '../access'
import { notifyAdmin } from '../lib/notify'
import { withUniqueOrderCodes } from '../lib/orderCodes'
import { verifyPhoneLast4 } from '../lib/orderVerify'
import { deductStock, sumByProduct } from '../lib/stock'
import { getSettings, toPricingSettings, toScheduleSettings } from '../lib/settings'
import {
  isOrderNumber,
  ISSUE_TYPES,
  ORDER_FLOW,
  PAYMENT_METHODS,
  SUBSTITUTION_PREFS,
  type DeliveryType,
  type IssueType,
  type OrderStatus,
  type SubstitutionPref,
  type Unit,
} from '../shared/constants'
import { normalizeCouponCode } from '../shared/coupon'
import { computeFinalTotal, computeQuote, isWeighedLine, round2, type PricingCoupon, type PricingLine } from '../shared/pricing'
import { addDaysYmd, availableSlots, isOpenNow, slotKey, turkeyParts, validateSlot } from '../shared/schedule'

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
  // Stok takipli ürünlerde sepet toplamı (aynı ürün iki satırda olabilir) stoğu aşamaz
  const wanted = sumByProduct(clean.map((i) => ({ product: i.productId, quantity: Math.round(Number(i.quantity) * 100) / 100 })))
  let tracked = false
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
    if (p.stockQty != null) {
      tracked = true
      if ((wanted.get(String(p.id)) ?? 0) > p.stockQty) {
        const msg = `${p.name} için yeterli stok yok (en fazla ${p.stockQty} ${p.unit})`
        if (!errors.includes(msg)) errors.push(msg)
        continue
      }
    }
    lines.push({
      productId: p.id,
      name: p.name,
      unit: p.unit as Unit,
      unitPrice: p.price,
      quantity: Math.round(Number(item.quantity) * 100) / 100,
      weightPerUnitKg: p.weightPerUnitKg,
      bulkTiers: (p.bulkTiers ?? []).map((t) => ({ minQty: t.minQty, unitPrice: t.unitPrice })),
      isWeighed: isWeighedLine({ unit: p.unit, isWeighed: p.isWeighed }),
      approxNote: p.approxNote ?? null,
    })
  }
  return { lines, errors, tracked }
}

async function resolveCoupon(
  payload: Payload,
  code: string | undefined,
  ctx: { userId?: string | number; phone?: string },
): Promise<{ coupon: PricingCoupon | null; couponError?: string; couponId?: string | number }> {
  if (!code?.trim()) return { coupon: null }
  const { docs } = await payload.find({
    collection: 'coupons',
    where: { code: { equals: normalizeCouponCode(code) }, active: { equals: true } },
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

// Kupon geçerli ama sepet alt limitin altındaysa kullanıcıya açıkça söyle
const couponMinError = (coupon: PricingCoupon | null, subtotal: number) =>
  coupon?.minCartTotal && subtotal < coupon.minCartTotal ? `Bu kupon ${coupon.minCartTotal} ₺ ve üzeri sepette geçerli` : null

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
    return json({ quote, errors, couponError: couponError ?? couponMinError(coupon, quote.subtotal), couponApplied: quote.discountSource === 'coupon' })
  },
}

// Bugün + yarın için randevu doluluğu (iptal edilenler sayılmaz). Anahtar: slotKey(tarih, etiket)
async function takenSlotCounts(payload: Payload, now = new Date()) {
  const today = turkeyParts(now).ymd
  const tomorrow = addDaysYmd(today, 1)
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      deliveryType: { equals: 'scheduled' },
      status: { not_equals: 'cancelled' },
      slotDate: { greater_than_equal: `${today}T00:00:00.000Z`, less_than_equal: `${tomorrow}T23:59:59.999Z` },
    },
    select: { slotDate: true, slotLabel: true },
    limit: 1000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const counts: Record<string, number> = {}
  for (const o of docs) {
    if (!o.slotDate || !o.slotLabel) continue
    const k = slotKey(o.slotDate.slice(0, 10), o.slotLabel)
    counts[k] = (counts[k] ?? 0) + 1
  }
  return counts
}

/** GET /api/orders/slots — şu an açık mıyız + bugün/yarın randevu aralıkları */
export const slotsEndpoint: Endpoint = {
  path: '/slots',
  method: 'get',
  handler: async (req) => {
    const settings = await getSettings(req.payload)
    const schedule = toScheduleSettings(settings)
    const now = new Date()
    const taken = await takenSlotCounts(req.payload, now)
    return json({
      openNow: isOpenNow(schedule.openingHours, now),
      etaMinutes: settings.avgDeliveryMinutes ?? 40,
      slots: availableSlots(schedule, now, taken),
    })
  },
}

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
      substitutionPref?: SubstitutionPref
      deliveryType?: DeliveryType
      slotDate?: string
      slotLabel?: string
      lat?: number | null
      lng?: number | null
      cashChangeFor?: number | null
      contactless?: boolean
      dontRingBell?: boolean
      contractAccepted?: boolean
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
    if (body.contractAccepted !== true) fieldErrors.contractAccepted = 'Devam etmek için sözleşmeyi onaylayın'
    if (Object.keys(fieldErrors).length) return json({ error: 'Lütfen bilgileri kontrol edin', fieldErrors }, 400)

    const { lines, errors, tracked } = await buildLines(payload, body.items)
    if (errors.length || !lines.length) return json({ error: errors[0] ?? 'Sepet boş' }, 400)

    const phone = phoneDigits(body.phone)
    const { coupon, couponError, couponId } = await resolveCoupon(payload, body.couponCode, { userId: isCustomer(req) ? req.user!.id : undefined, phone })
    if (couponError) return json({ error: couponError, fieldErrors: { couponCode: couponError } }, 400)

    const quote = computeQuote(lines, toPricingSettings(settings), { coupon, userDiscountPercent: userDiscount(req), forceCar: body.forceCar })
    if (quote.belowMinimum) return json({ error: `Minimum sipariş tutarı ${quote.minOrderAmount} ₺` }, 400)

    // Teslimat zamanı (Türkiye saatiyle). Araçla teslimat her zaman randevuludur.
    const now = new Date()
    const schedule = toScheduleSettings(settings)
    const deliveryType: DeliveryType = body.deliveryType === 'scheduled' ? 'scheduled' : 'now'
    if (deliveryType === 'now') {
      if (quote.vehicle === 'car') return json({ error: 'Araçla teslimat için bir teslimat saati seçin', fieldErrors: { deliveryType: 'Teslimat saati seçin' } }, 400)
      if (!isOpenNow(schedule.openingHours, now)) return json({ error: 'Şu an kapalıyız, lütfen randevulu teslimat seçin', fieldErrors: { deliveryType: 'Şu an kapalıyız' } }, 400)
    } else {
      const slotError = validateSlot(schedule, now, await takenSlotCounts(payload, now), body.slotDate, body.slotLabel)
      if (slotError) return json({ error: slotError, fieldErrors: { deliveryType: slotError } }, 400)
    }

    // Harita konumu opsiyonel; Türkiye sınırları dışındaysa yok sayılır
    const lat = Number(body.lat)
    const lng = Number(body.lng)
    const hasPin = body.lat != null && body.lng != null && lat >= 35 && lat <= 43 && lng >= 25 && lng <= 45

    const cashChangeFor = body.paymentMethod === 'cash' && Number(body.cashChangeFor) > 0 ? round2(Number(body.cashChangeFor)) : undefined
    if (cashChangeFor && cashChangeFor < quote.total) {
      return json({ error: 'Para üstü tutarı sipariş toplamından az olamaz', fieldErrors: { cashChangeFor: 'Sipariş toplamından az olamaz' } }, 400)
    }

    // Sipariş no (Türkiye tarihiyle) + takip kodu kriptografik rastgele; unique çakışmasında yeni kodla tekrar denenir
    const order = await withUniqueOrderCodes(({ orderNumber, trackingCode }) =>
      payload.create({
        collection: 'orders',
        overrideAccess: true,
        data: {
          orderNumber,
          trackingCode,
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
            isWeighed: isWeighedLine(l),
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
          cashChangeFor,
          source: body.source === 'app' ? 'app' : 'web',
          substitutionPref: body.substitutionPref && body.substitutionPref in SUBSTITUTION_PREFS ? body.substitutionPref : 'call',
          deliveryType,
          // Gün öğlen UTC olarak saklanır → hangi saat diliminde gösterilirse gösterilsin aynı gün kalır
          slotDate: deliveryType === 'scheduled' ? `${body.slotDate}T12:00:00.000Z` : undefined,
          slotLabel: deliveryType === 'scheduled' ? body.slotLabel : undefined,
          lat: hasPin ? lat : undefined,
          lng: hasPin ? lng : undefined,
          contactless: Boolean(body.contactless),
          dontRingBell: Boolean(body.dontRingBell),
          contractAcceptedAt: now.toISOString(),
          stockDeducted: tracked,
        },
      }),
    )

    // Sipariş oluştu → stok düş. Hata siparişi bozmaz (müşteri tekrar denerse mükerrer sipariş olur)
    if (tracked) {
      await deductStock(payload, quote.lines.map((l) => ({ product: l.productId, quantity: l.quantity }))).catch((err) =>
        payload.logger.error({ err }, `[stock] ${order.orderNumber} stok düşülemedi`),
      )
    }

    if (couponId && quote.discountSource === 'coupon') {
      const c = await payload.findByID({ collection: 'coupons', id: couponId, overrideAccess: true })
      await payload.update({ collection: 'coupons', id: couponId, data: { usedCount: (c.usedCount ?? 0) + 1 }, overrideAccess: true })
    }

    return json({ orderNumber: order.orderNumber, trackingCode: order.trackingCode, total: order.total, id: order.id }, 201)
  },
}

/**
 * GET /api/orders/track/:code — herkese açık takip (adres/müşteri telefonu döndürmez).
 * Takip kodu (rastgele) tek başına yeter. Sipariş no tahmin edilebilir → ?phone=son 4 hane şart;
 * yanıtta trackingCode döner, istemci takip koduyla devam eder.
 */
export const trackEndpoint: Endpoint = {
  path: '/track/:code',
  method: 'get',
  handler: async (req) => {
    const code = String(req.routeParams?.code ?? '').toUpperCase().trim()
    const byOrderNumber = isOrderNumber(code)
    const { docs } = await req.payload.find({
      collection: 'orders',
      where: byOrderNumber ? { orderNumber: { equals: code } } : { trackingCode: { equals: code } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    const o = docs[0]
    if (byOrderNumber) {
      const phone = (req.query as Record<string, unknown> | undefined)?.phone
      if (!phone) return json({ error: 'Sipariş numarasıyla takip için telefon numaranızın son 4 hanesini girin', needsPhone: true }, 403)
      // Sipariş yok / telefon tutmuyor → aynı yanıt (sipariş no taramasını zorlaştırır)
      const check = verifyPhoneLast4(o ? `o${o.id}` : `c${code}`, o?.phone, phone)
      if (check === 'locked') return json({ error: 'Çok fazla hatalı deneme. Lütfen biraz sonra tekrar deneyin.', needsPhone: true }, 429)
      if (check !== 'ok' || !o) return json({ error: 'Sipariş numarası veya telefonun son 4 hanesi eşleşmedi', needsPhone: true }, 403)
    }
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
      finalTotal: o.finalTotal ?? null,
      hasWeighed: (o.items ?? []).some((i) => i.isWeighed),
      paymentMethod: o.paymentMethod,
      itemCount: o.items?.length ?? 0,
      deliveryType: o.deliveryType ?? 'now',
      slotDate: o.slotDate ? o.slotDate.slice(0, 10) : null,
      slotLabel: o.slotLabel ?? null,
      rated: Boolean(o.ratedAt),
      rating: o.rating ?? null,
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
    try {
      const updated = await req.payload.update({ collection: 'orders', id: order.id, data: { status: body.status }, overrideAccess: true })
      return json({ ok: true, status: updated.status })
    } catch (err) {
      // Durum geçiş kuralı (Orders beforeChange) → Türkçe mesajı aynen ilet
      const e = err as { status?: number; message?: string; data?: { errors?: { message?: string }[] } }
      if (e.status && e.status < 500) return json({ error: e.data?.errors?.[0]?.message ?? e.message ?? 'Güncellenemedi' }, e.status)
      throw err
    }
  },
}

type AdjustItem = { id: string; deliveredQty?: number | null; removed?: boolean }

/** POST /api/orders/courier-adjust — kapıda gerçek miktar / "almadı" düzeltmesi; kesin tutarı döner */
export const courierAdjustEndpoint: Endpoint = {
  path: '/courier-adjust',
  method: 'post',
  handler: async (req) => {
    if (!isCourier(req) && !isAdmin(req)) return json({ error: 'Yetkisiz' }, 401)
    const body = await readBody<{ orderId: string | number; items: AdjustItem[] }>(req)
    const order = await req.payload.findByID({ collection: 'orders', id: body.orderId, depth: 0, overrideAccess: true }).catch(() => null)
    if (!order) return json({ error: 'Sipariş bulunamadı' }, 404)
    if (!isAdmin(req)) {
      if (String(order.courier) !== String(req.user!.id)) return json({ error: 'Bu sipariş size atanmamış' }, 403)
      if (order.status === 'delivered' || order.status === 'cancelled') return json({ error: 'Bu sipariş kapanmış, düzenlenemez' }, 400)
    }
    const changes = new Map((Array.isArray(body.items) ? body.items : []).map((i) => [String(i.id), i]))
    const items = (order.items ?? []).map((line) => {
      const c = changes.get(String(line.id))
      if (!c) return line
      const qty = c.deliveredQty == null || String(c.deliveredQty).trim() === '' ? null : Number(c.deliveredQty)
      // Makul sınır: negatif olamaz, sipariş miktarının 3 katını aşamaz. lineTotal sipariş anındaki tutar olarak kalır.
      const deliveredQty = qty != null && Number.isFinite(qty) && qty >= 0 && qty <= line.quantity * 3 ? Math.round(qty * 1000) / 1000 : null
      return { ...line, deliveredQty, removed: Boolean(c.removed) }
    })
    const updated = await req.payload.update({ collection: 'orders', id: order.id, data: { items }, overrideAccess: true })
    const finalTotal = updated.finalTotal ?? computeFinalTotal(items, updated.discount ?? 0, updated.deliveryFee ?? 0).total
    return json({ ok: true, finalTotal, items: updated.items })
  },
}

/** POST /api/orders/rate — teslim sonrası puan + sorun bildirimi (telefonun son 4 hanesiyle doğrulanır, bir kez) */
export const rateEndpoint: Endpoint = {
  path: '/rate',
  method: 'post',
  handler: async (req) => {
    const body = await readBody<{ trackingCode: string; phoneLast4: string; rating: number; comment?: string; issueType?: IssueType; issueNote?: string }>(req)
    const code = String(body.trackingCode ?? '').toUpperCase().trim()
    const rating = Math.round(Number(body.rating))
    if (!code || !(rating >= 1 && rating <= 5)) return json({ error: 'Lütfen 1-5 arası puan verin' }, 400)
    const { docs } = await req.payload.find({
      collection: 'orders',
      where: { or: [{ trackingCode: { equals: code } }, { orderNumber: { equals: code } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const o = docs[0]
    // Sipariş yok / telefon tutmuyor → aynı yanıt (kod tahminini zorlaştırır)
    const check = verifyPhoneLast4(o ? `o${o.id}` : `c${code}`, o?.phone, body.phoneLast4)
    if (check === 'locked') return json({ error: 'Çok fazla hatalı deneme. Lütfen biraz sonra tekrar deneyin.' }, 429)
    if (check !== 'ok' || !o) return json({ error: 'Telefon numarasının son 4 hanesi eşleşmedi' }, 403)
    if (o.status !== 'delivered') return json({ error: 'Değerlendirme teslimattan sonra yapılabilir' }, 400)
    if (o.ratedAt) return json({ error: 'Bu sipariş zaten değerlendirildi' }, 409)

    const issueType = body.issueType && body.issueType in ISSUE_TYPES ? body.issueType : undefined
    const comment = body.comment?.trim().slice(0, 1000) || undefined
    const issueNote = body.issueNote?.trim().slice(0, 1000) || undefined
    await req.payload.update({
      collection: 'orders',
      id: o.id,
      data: { rating, ratingComment: comment, issueType, issueNote, ratedAt: new Date().toISOString() },
      overrideAccess: true,
    })
    if (rating <= 2 || issueType) {
      await notifyAdmin(req.payload, {
        subject: `⚠️ Düşük puan / sorun — ${o.orderNumber} (${rating}/5)`,
        lines: [
          `Müşteri: ${o.customerName} • ${o.phone}`,
          `Puan: ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}`,
          comment ? `Yorum: ${comment}` : '',
          issueType ? `Sorun: ${ISSUE_TYPES[issueType]}` : '',
          issueNote ? `Açıklama: ${issueNote}` : '',
        ].filter(Boolean),
      })
    }
    return json({ ok: true })
  },
}
