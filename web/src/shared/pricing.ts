// Sepet / sipariş tutar hesabı — TEK KAYNAK.
// Sunucu (checkout endpoint) son sözü söyler; web ve mobil aynı fonksiyonla
// kullanıcıya önizleme gösterir, böylece ekranda görülen = faturalanan.

import type { DeliveryVehicle, Unit } from './constants'
import { turkeyParts } from './schedule'

export type BulkTier = { minQty: number; unitPrice: number }

export type PricingLine = {
  productId: string | number
  name: string
  unit: Unit
  unitPrice: number
  quantity: number
  weightPerUnitKg?: number | null
  bulkTiers?: BulkTier[] | null
  // Tartılı ürün: kapıda gerçek gramaja göre tutar değişebilir (boşsa birim kg ise tartılı sayılır)
  isWeighed?: boolean | null
  approxNote?: string | null
}

export type PricingSettings = {
  minOrderAmount: number
  freeDeliveryThreshold: number
  motorDeliveryFee: number
  carDeliveryFee: number
  carFreeDeliveryThreshold: number
  carWeightThresholdKg: number
  cartTierDiscounts: { minTotal: number; percent: number }[]
}

export type PricingCoupon = {
  code: string
  type: 'percent' | 'fixed'
  value: number
  minCartTotal?: number | null
}

export type QuoteLine = PricingLine & { effectiveUnitPrice: number; lineTotal: number; bulkApplied: boolean }

export type Quote = {
  lines: QuoteLine[]
  subtotal: number
  totalWeightKg: number
  vehicle: DeliveryVehicle
  deliveryFee: number
  discount: number
  discountSource: 'none' | 'coupon' | 'tier' | 'user'
  discountLabel: string
  total: number
  minOrderAmount: number
  belowMinimum: boolean
  amountToFreeDelivery: number
}

export const DEFAULT_PRICING: PricingSettings = {
  minOrderAmount: 250,
  freeDeliveryThreshold: 750,
  motorDeliveryFee: 39.9,
  carDeliveryFee: 89.9,
  carFreeDeliveryThreshold: 2500,
  carWeightThresholdKg: 25,
  cartTierDiscounts: [
    { minTotal: 1500, percent: 5 },
    { minTotal: 3000, percent: 10 },
  ],
}

// toPrecision: 1.005 * 100 = 100.49999… kayan nokta hatası yüzünden aşağı yuvarlanmasın
export const round2 = (n: number) => Math.round(Number((n * 100).toPrecision(15))) / 100

export const formatTL = (n: number) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2 }).format(n)

// Toplu alım: miktar kademeye ulaşınca birim fiyat düşer
export function effectiveUnitPrice(line: Pick<PricingLine, 'unitPrice' | 'quantity' | 'bulkTiers'>) {
  const tiers = [...(line.bulkTiers ?? [])].sort((a, b) => b.minQty - a.minQty)
  const tier = tiers.find((t) => line.quantity >= t.minQty && t.unitPrice < line.unitPrice)
  return { price: tier ? tier.unitPrice : line.unitPrice, bulkApplied: Boolean(tier) }
}

export function lineWeightKg(line: Pick<PricingLine, 'unit' | 'quantity' | 'weightPerUnitKg'>) {
  if (line.unit === 'kg') return line.quantity
  return line.quantity * (line.weightPerUnitKg ?? 0.5)
}

/**
 * İndirim kuralı (altingida45 mantığı): kampanyalar BİRLEŞMEZ.
 * Kupon, sepet kademesi ve kullanıcıya özel indirim arasından EN YÜKSEĞİ uygulanır.
 */
export function computeQuote(
  lines: PricingLine[],
  settings: PricingSettings = DEFAULT_PRICING,
  opts: { coupon?: PricingCoupon | null; userDiscountPercent?: number | null; forceCar?: boolean } = {},
): Quote {
  const quoteLines: QuoteLine[] = lines.map((l) => {
    const { price, bulkApplied } = effectiveUnitPrice(l)
    return { ...l, effectiveUnitPrice: price, lineTotal: round2(price * l.quantity), bulkApplied }
  })
  const subtotal = round2(quoteLines.reduce((s, l) => s + l.lineTotal, 0))
  const totalWeightKg = round2(quoteLines.reduce((s, l) => s + lineWeightKg(l), 0))

  // İndirim adayları
  const candidates: { amount: number; source: Quote['discountSource']; label: string }[] = []
  const { coupon, userDiscountPercent } = opts
  if (coupon && subtotal >= (coupon.minCartTotal ?? 0)) {
    const amount = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value
    candidates.push({ amount, source: 'coupon', label: `Kupon (${coupon.code})` })
  }
  const tier = [...settings.cartTierDiscounts]
    .sort((a, b) => b.minTotal - a.minTotal)
    .find((t) => subtotal >= t.minTotal)
  if (tier) candidates.push({ amount: (subtotal * tier.percent) / 100, source: 'tier', label: `Sepette %${tier.percent} indirim` })
  if (userDiscountPercent && userDiscountPercent > 0) {
    candidates.push({
      amount: (subtotal * userDiscountPercent) / 100,
      source: 'user',
      label: `Size özel %${userDiscountPercent} indirim`,
    })
  }
  const best = candidates.sort((a, b) => b.amount - a.amount)[0]
  const discount = best ? round2(Math.min(best.amount, subtotal)) : 0

  // Araç seçimi: ağır/toplu siparişler araçla, diğerleri motorla
  const vehicle: DeliveryVehicle =
    opts.forceCar || totalWeightKg >= settings.carWeightThresholdKg ? 'car' : 'motor'
  const afterDiscount = subtotal - discount
  let deliveryFee: number
  let amountToFreeDelivery: number
  if (vehicle === 'car') {
    deliveryFee = afterDiscount >= settings.carFreeDeliveryThreshold ? 0 : settings.carDeliveryFee
    amountToFreeDelivery = Math.max(0, settings.carFreeDeliveryThreshold - afterDiscount)
  } else {
    deliveryFee = afterDiscount >= settings.freeDeliveryThreshold ? 0 : settings.motorDeliveryFee
    amountToFreeDelivery = Math.max(0, settings.freeDeliveryThreshold - afterDiscount)
  }

  return {
    lines: quoteLines,
    subtotal,
    totalWeightKg,
    vehicle,
    deliveryFee: round2(deliveryFee),
    discount,
    discountSource: best?.source ?? 'none',
    discountLabel: best?.label ?? '',
    total: round2(afterDiscount + deliveryFee),
    minOrderAmount: settings.minOrderAmount,
    belowMinimum: subtotal < settings.minOrderAmount,
    amountToFreeDelivery: round2(amountToFreeDelivery),
  }
}

export const isWeighedLine = (line: { unit: string; isWeighed?: boolean | null }) => line.isWeighed ?? line.unit === 'kg'

export type DeliveredLine = {
  quantity: number
  unitPrice: number
  deliveredQty?: number | null
  removed?: boolean | null
}

/**
 * Kapıda kesinleşen tutar: teslim edilen miktar (yoksa sipariş miktarı) × aynı birim fiyat,
 * çıkarılan kalemler hariç. İndirim yeni ara toplamı aşamaz; teslimat ücreti aynen kalır.
 */
export function computeFinalTotal(items: DeliveredLine[], discount = 0, deliveryFee = 0) {
  const subtotal = round2(
    items.filter((i) => !i.removed).reduce((s, i) => s + round2(Number(i.unitPrice) * Number(i.deliveredQty ?? i.quantity)), 0),
  )
  const finalDiscount = round2(Math.min(Math.max(0, discount), subtotal))
  return { subtotal, discount: finalDiscount, total: round2(subtotal - finalDiscount + Math.max(0, deliveryFee)) }
}

// Bu ay mevsiminde mi? (seasonMonths: 1..12 string dizisi). Ay Türkiye saatine göre (sunucu UTC olabilir).
export function isInSeason(seasonMonths: (string | number)[] | null | undefined, date = new Date()) {
  if (!seasonMonths || seasonMonths.length === 0) return false
  const m = Number(turkeyParts(date).ymd.slice(5, 7))
  return seasonMonths.map(Number).includes(m)
}
