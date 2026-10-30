import { afterEach, describe, expect, it } from 'vitest'
import {
  computeFinalTotal,
  computeQuote,
  DEFAULT_PRICING,
  effectiveUnitPrice,
  isInSeason,
  isWeighedLine,
  lineWeightKg,
  round2,
  type PricingLine,
  type PricingSettings,
} from '@/shared/pricing'

// Yardımcı: tek kalemlik sepet (adet, 0.5 kg varsayılan ağırlık)
const line = (over: Partial<PricingLine> = {}): PricingLine => ({
  productId: 1,
  name: 'Domates',
  unit: 'adet',
  unitPrice: 100,
  quantity: 1,
  ...over,
})

const settings = (over: Partial<PricingSettings> = {}): PricingSettings => ({ ...DEFAULT_PRICING, ...over })

describe('round2', () => {
  it('rounds to 2 decimals', () => {
    expect(round2(12.345)).toBe(12.35)
    expect(round2(0.1 + 0.2)).toBe(0.3)
    expect(round2(19.99 * 3)).toBe(59.97)
    expect(round2(10)).toBe(10)
  })

  // Kayan nokta: 2.01 TL/kg × 0.5 kg = 1.005 → 1.01 olmalı (eskiden 1.00 çıkıyordu)
  it('rounds half-cent values up', () => {
    expect(round2(1.005)).toBe(1.01)
    expect(round2(2.01 * 0.5)).toBe(1.01)
    expect(round2(1.255)).toBe(1.26)
  })
})

describe('effectiveUnitPrice (bulk tiers)', () => {
  const bulkTiers = [
    { minQty: 5, unitPrice: 90 },
    { minQty: 10, unitPrice: 80 },
  ]

  it('uses the list price without tiers', () => {
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 20, bulkTiers: null })).toEqual({ price: 100, bulkApplied: false })
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 20 })).toEqual({ price: 100, bulkApplied: false })
  })

  it('uses the list price below the lowest tier', () => {
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 4, bulkTiers })).toEqual({ price: 100, bulkApplied: false })
  })

  it('applies a tier exactly at minQty', () => {
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 5, bulkTiers })).toEqual({ price: 90, bulkApplied: true })
  })

  it('picks the highest reached tier regardless of input order', () => {
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 12, bulkTiers })).toEqual({ price: 80, bulkApplied: true })
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 12, bulkTiers: [...bulkTiers].reverse() })).toEqual({
      price: 80,
      bulkApplied: true,
    })
  })

  it('ignores tiers that are not cheaper than the list price', () => {
    expect(effectiveUnitPrice({ unitPrice: 100, quantity: 12, bulkTiers: [{ minQty: 10, unitPrice: 100 }] })).toEqual({
      price: 100,
      bulkApplied: false,
    })
    // Hatalı (pahalı) üst kademe atlanır, alttaki geçerli kademe uygulanır
    expect(
      effectiveUnitPrice({
        unitPrice: 100,
        quantity: 12,
        bulkTiers: [
          { minQty: 5, unitPrice: 95 },
          { minQty: 10, unitPrice: 120 },
        ],
      }),
    ).toEqual({ price: 95, bulkApplied: true })
  })

  it('does not mutate the input tiers', () => {
    const tiers = [
      { minQty: 5, unitPrice: 90 },
      { minQty: 10, unitPrice: 80 },
    ]
    effectiveUnitPrice({ unitPrice: 100, quantity: 12, bulkTiers: tiers })
    expect(tiers[0].minQty).toBe(5)
  })
})

describe('lineWeightKg / isWeighedLine', () => {
  it('kg lines weigh their quantity', () => {
    expect(lineWeightKg({ unit: 'kg', quantity: 2.5 })).toBe(2.5)
  })

  it('non-kg lines use weightPerUnitKg, defaulting to 0.5 kg', () => {
    expect(lineWeightKg({ unit: 'adet', quantity: 4 })).toBe(2)
    expect(lineWeightKg({ unit: 'adet', quantity: 4, weightPerUnitKg: null })).toBe(2)
    expect(lineWeightKg({ unit: 'kasa', quantity: 2, weightPerUnitKg: 12 })).toBe(24)
    // 0 açıkça verilirse 0 kalır (?? yalnızca null/undefined'da varsayılana düşer)
    expect(lineWeightKg({ unit: 'demet', quantity: 3, weightPerUnitKg: 0 })).toBe(0)
  })

  it('kg lines are weighed by default, overridable with isWeighed', () => {
    expect(isWeighedLine({ unit: 'kg' })).toBe(true)
    expect(isWeighedLine({ unit: 'adet' })).toBe(false)
    expect(isWeighedLine({ unit: 'kg', isWeighed: false })).toBe(false)
    expect(isWeighedLine({ unit: 'adet', isWeighed: true })).toBe(true)
    expect(isWeighedLine({ unit: 'kg', isWeighed: null })).toBe(true)
  })
})

describe('computeQuote', () => {
  describe('subtotal and lines', () => {
    it('returns an empty quote for an empty cart', () => {
      const q = computeQuote([])
      expect(q.subtotal).toBe(0)
      expect(q.lines).toEqual([])
      expect(q.totalWeightKg).toBe(0)
      expect(q.vehicle).toBe('motor')
      expect(q.discount).toBe(0)
      expect(q.discountSource).toBe('none')
      expect(q.discountLabel).toBe('')
      expect(q.deliveryFee).toBe(DEFAULT_PRICING.motorDeliveryFee)
      expect(q.belowMinimum).toBe(true)
      expect(q.amountToFreeDelivery).toBe(DEFAULT_PRICING.freeDeliveryThreshold)
    })

    it('sums rounded line totals and keeps line metadata', () => {
      const q = computeQuote([
        line({ productId: 'a', unit: 'kg', unitPrice: 24.9, quantity: 1.5 }), // 37.35
        line({ productId: 'b', unitPrice: 19.99, quantity: 3 }), // 59.97
      ])
      expect(q.lines.map((l) => l.lineTotal)).toEqual([37.35, 59.97])
      expect(q.lines[0]).toMatchObject({ productId: 'a', effectiveUnitPrice: 24.9, bulkApplied: false })
      expect(q.subtotal).toBe(97.32)
    })

    it('applies bulk tiers per line', () => {
      const q = computeQuote([
        line({ unitPrice: 100, quantity: 10, bulkTiers: [{ minQty: 10, unitPrice: 80 }] }),
      ])
      expect(q.lines[0]).toMatchObject({ effectiveUnitPrice: 80, lineTotal: 800, bulkApplied: true })
      expect(q.subtotal).toBe(800)
    })

    it('rounds totals to 2 decimals', () => {
      const q = computeQuote([line({ unit: 'kg', unitPrice: 33.33, quantity: 0.333 })], settings({ minOrderAmount: 0 }))
      expect(q.lines[0].lineTotal).toBe(11.1) // 11.09889
      expect(q.subtotal).toBe(11.1)
      expect(q.total).toBe(round2(11.1 + DEFAULT_PRICING.motorDeliveryFee))
      expect(Number.isInteger(Math.round(q.total * 100))).toBe(true)
    })
  })

  describe('minimum order', () => {
    it('flags carts below the minimum (pre-discount subtotal)', () => {
      expect(computeQuote([line({ unitPrice: 249.99 })]).belowMinimum).toBe(true)
      expect(computeQuote([line({ unitPrice: 250 })]).belowMinimum).toBe(false)
      expect(computeQuote([line({ unitPrice: 250 })]).minOrderAmount).toBe(250)
    })

    it('uses the configured minimum', () => {
      const q = computeQuote([line({ unitPrice: 100 })], settings({ minOrderAmount: 50 }))
      expect(q.belowMinimum).toBe(false)
      expect(q.minOrderAmount).toBe(50)
    })

    it('checks the minimum against the subtotal, not the discounted amount', () => {
      // 260 ₺ sepet, 20 ₺ kupon → indirim sonrası 240 < 250 ama sipariş minimumu geçer
      const q = computeQuote([line({ unitPrice: 260 })], DEFAULT_PRICING, {
        coupon: { code: 'X20', type: 'fixed', value: 20 },
      })
      expect(q.subtotal - q.discount).toBe(240)
      expect(q.belowMinimum).toBe(false)
    })
  })

  describe('vehicle selection', () => {
    it('uses motor below the weight threshold', () => {
      const q = computeQuote([line({ unit: 'kg', unitPrice: 10, quantity: 24.5 })])
      expect(q.totalWeightKg).toBe(24.5)
      expect(q.vehicle).toBe('motor')
    })

    it('uses car at/above the weight threshold (>=)', () => {
      expect(computeQuote([line({ unit: 'kg', unitPrice: 10, quantity: 25 })]).vehicle).toBe('car')
      expect(computeQuote([line({ unit: 'kg', unitPrice: 10, quantity: 30 })]).vehicle).toBe('car')
    })

    it('sums weights across kg and piece lines (0.5 kg default per piece)', () => {
      const q = computeQuote([
        line({ productId: 1, unit: 'kg', unitPrice: 10, quantity: 20 }),
        line({ productId: 2, unit: 'adet', unitPrice: 10, quantity: 10 }), // 5 kg
      ])
      expect(q.totalWeightKg).toBe(25)
      expect(q.vehicle).toBe('car')
    })

    it('uses weightPerUnitKg for crates', () => {
      const q = computeQuote([line({ unit: 'kasa', unitPrice: 300, quantity: 2, weightPerUnitKg: 15 })])
      expect(q.totalWeightKg).toBe(30)
      expect(q.vehicle).toBe('car')
    })

    it('forceCar overrides the weight rule', () => {
      const q = computeQuote([line({ unitPrice: 300 })], DEFAULT_PRICING, { forceCar: true })
      expect(q.vehicle).toBe('car')
      expect(q.deliveryFee).toBe(DEFAULT_PRICING.carDeliveryFee)
    })

    it('respects a custom weight threshold', () => {
      const q = computeQuote([line({ unit: 'kg', unitPrice: 10, quantity: 10 })], settings({ carWeightThresholdKg: 10 }))
      expect(q.vehicle).toBe('car')
    })
  })

  describe('delivery fee and free delivery', () => {
    it('charges the motor fee below the free threshold', () => {
      const q = computeQuote([line({ unitPrice: 500 })])
      expect(q.deliveryFee).toBe(39.9)
      expect(q.amountToFreeDelivery).toBe(250)
      expect(q.total).toBe(539.9)
    })

    it('motor delivery is free exactly at the threshold', () => {
      const q = computeQuote([line({ unitPrice: 750 })])
      expect(q.deliveryFee).toBe(0)
      expect(q.amountToFreeDelivery).toBe(0)
      expect(q.total).toBe(750)
    })

    it('car delivery uses its own (higher) threshold and fee', () => {
      const heavy = (price: number) => line({ unit: 'kg', unitPrice: price / 30, quantity: 30 })
      const below = computeQuote([heavy(1000)])
      expect(below.vehicle).toBe('car')
      expect(below.deliveryFee).toBe(89.9)
      // 1000 ₺ sepet; 1500 altı → kademe indirimi yok
      expect(below.amountToFreeDelivery).toBe(1500)

      // Motor eşiği (750) aşılsa da araçla teslimat ücretlidir
      expect(computeQuote([heavy(800)]).deliveryFee).toBe(89.9)

      const atThreshold = computeQuote([line({ unit: 'kg', unitPrice: 100, quantity: 25 })], settings({ cartTierDiscounts: [] }))
      expect(atThreshold.subtotal).toBe(2500)
      expect(atThreshold.deliveryFee).toBe(0)
      expect(atThreshold.amountToFreeDelivery).toBe(0)
    })

    it('decides free delivery on the discounted amount', () => {
      // 760 ₺ sepet - 20 ₺ kupon = 740 < 750 → teslimat ücretli
      const q = computeQuote([line({ unitPrice: 760 })], DEFAULT_PRICING, {
        coupon: { code: 'X20', type: 'fixed', value: 20 },
      })
      expect(q.discount).toBe(20)
      expect(q.deliveryFee).toBe(39.9)
      expect(q.amountToFreeDelivery).toBe(10)
      expect(q.total).toBe(779.9)
    })

    it('car free-delivery check also uses the discounted amount (tier discount can drop it below)', () => {
      // 2600 ₺, araç: %5 kademe → 2470 < 2500 → ücretli
      const q = computeQuote([line({ unit: 'kg', unitPrice: 104, quantity: 25 })])
      expect(q.subtotal).toBe(2600)
      expect(q.discount).toBe(130)
      expect(q.deliveryFee).toBe(89.9)
      expect(q.amountToFreeDelivery).toBe(30)
      expect(q.total).toBe(round2(2470 + 89.9))
    })
  })

  describe('discounts (highest wins, never combined)', () => {
    it('no discount below the first cart tier', () => {
      const q = computeQuote([line({ unitPrice: 1499.99 })])
      expect(q.discount).toBe(0)
      expect(q.discountSource).toBe('none')
    })

    it('applies cart tier discounts at their thresholds', () => {
      const t1 = computeQuote([line({ unitPrice: 1500 })])
      expect(t1.discount).toBe(75)
      expect(t1.discountSource).toBe('tier')
      expect(t1.discountLabel).toBe('Sepette %5 indirim')

      const t2 = computeQuote([line({ unitPrice: 3000 })])
      expect(t2.discount).toBe(300)
      expect(t2.discountLabel).toBe('Sepette %10 indirim')
    })

    it('picks the highest reached tier regardless of configured order', () => {
      const q = computeQuote(
        [line({ unitPrice: 3500 })],
        settings({
          cartTierDiscounts: [
            { minTotal: 3000, percent: 10 },
            { minTotal: 1500, percent: 5 },
          ],
        }),
      )
      expect(q.discount).toBe(350)
    })

    it('applies a percent coupon', () => {
      const q = computeQuote([line({ unitPrice: 400 })], DEFAULT_PRICING, {
        coupon: { code: 'HOSGELDIN', type: 'percent', value: 10 },
      })
      expect(q.discount).toBe(40)
      expect(q.discountSource).toBe('coupon')
      expect(q.discountLabel).toBe('Kupon (HOSGELDIN)')
      expect(q.total).toBe(round2(360 + 39.9))
    })

    it('applies a fixed coupon', () => {
      const q = computeQuote([line({ unitPrice: 400 })], DEFAULT_PRICING, {
        coupon: { code: 'TL50', type: 'fixed', value: 50 },
      })
      expect(q.discount).toBe(50)
      expect(q.discountSource).toBe('coupon')
    })

    it('ignores a coupon below its minCartTotal (inclusive threshold)', () => {
      const coupon = { code: 'MIN500', type: 'fixed' as const, value: 50, minCartTotal: 500 }
      const below = computeQuote([line({ unitPrice: 499 })], DEFAULT_PRICING, { coupon })
      expect(below.discount).toBe(0)
      expect(below.discountSource).toBe('none')
      const at = computeQuote([line({ unitPrice: 500 })], DEFAULT_PRICING, { coupon })
      expect(at.discount).toBe(50)
    })

    it('treats a null minCartTotal as 0', () => {
      const q = computeQuote([line({ unitPrice: 100 })], DEFAULT_PRICING, {
        coupon: { code: 'A', type: 'fixed', value: 10, minCartTotal: null },
      })
      expect(q.discount).toBe(10)
    })

    it('caps a fixed coupon at the subtotal', () => {
      const q = computeQuote([line({ unitPrice: 30 })], settings({ minOrderAmount: 0 }), {
        coupon: { code: 'BIG', type: 'fixed', value: 100 },
      })
      expect(q.discount).toBe(30)
      expect(q.total).toBe(39.9) // yalnızca teslimat
    })

    it('caps a >100% coupon at the subtotal', () => {
      const q = computeQuote([line({ unitPrice: 300 })], DEFAULT_PRICING, {
        coupon: { code: 'P150', type: 'percent', value: 150 },
      })
      expect(q.discount).toBe(300)
    })

    it('tier beats a smaller coupon', () => {
      // 2000 ₺: kademe %5 = 100, kupon 50
      const q = computeQuote([line({ unitPrice: 2000 })], DEFAULT_PRICING, {
        coupon: { code: 'TL50', type: 'fixed', value: 50 },
      })
      expect(q.discount).toBe(100)
      expect(q.discountSource).toBe('tier')
    })

    it('coupon beats a smaller tier', () => {
      const q = computeQuote([line({ unitPrice: 2000 })], DEFAULT_PRICING, {
        coupon: { code: 'P8', type: 'percent', value: 8 },
      })
      expect(q.discount).toBe(160)
      expect(q.discountSource).toBe('coupon')
    })

    it('user discount wins when highest', () => {
      const q = computeQuote([line({ unitPrice: 2000 })], DEFAULT_PRICING, {
        coupon: { code: 'TL50', type: 'fixed', value: 50 },
        userDiscountPercent: 12,
      })
      expect(q.discount).toBe(240)
      expect(q.discountSource).toBe('user')
      expect(q.discountLabel).toBe('Size özel %12 indirim')
    })

    it('user discount applies even below the cart tiers', () => {
      const q = computeQuote([line({ unitPrice: 300 })], DEFAULT_PRICING, { userDiscountPercent: 3 })
      expect(q.discount).toBe(9)
      expect(q.discountSource).toBe('user')
    })

    it('ignores zero, negative or null user discounts', () => {
      for (const userDiscountPercent of [0, -5, null, undefined]) {
        const q = computeQuote([line({ unitPrice: 300 })], DEFAULT_PRICING, { userDiscountPercent })
        expect(q.discountSource).toBe('none')
        expect(q.discount).toBe(0)
      }
    })

    it('on a tie, the coupon wins (evaluated first, stable sort)', () => {
      // 2000 ₺: kupon 100 = kademe %5 = kullanıcı %5
      const q = computeQuote([line({ unitPrice: 2000 })], DEFAULT_PRICING, {
        coupon: { code: 'TL100', type: 'fixed', value: 100 },
        userDiscountPercent: 5,
      })
      expect(q.discount).toBe(100)
      expect(q.discountSource).toBe('coupon')
    })

    it('on a tie between tier and user discount, the tier wins', () => {
      const q = computeQuote([line({ unitPrice: 2000 })], DEFAULT_PRICING, { userDiscountPercent: 5 })
      expect(q.discountSource).toBe('tier')
    })

    it('tier is evaluated on the bulk-discounted subtotal', () => {
      // 20 × 100 = 2000 liste, kademe fiyatı 70 → 1400 < 1500 → sepet indirimi yok
      const q = computeQuote([line({ unitPrice: 100, quantity: 20, bulkTiers: [{ minQty: 20, unitPrice: 70 }] })])
      expect(q.subtotal).toBe(1400)
      expect(q.discount).toBe(0)
    })

    it('rounds the discount to 2 decimals', () => {
      const q = computeQuote([line({ unitPrice: 333.33 })], DEFAULT_PRICING, {
        coupon: { code: 'P7', type: 'percent', value: 7 },
      })
      expect(q.discount).toBe(23.33) // 23.3331
      expect(q.total).toBe(round2(333.33 - 23.33 + 39.9))
    })

    it('has no tier discount when tiers are empty', () => {
      const q = computeQuote([line({ unitPrice: 5000 })], settings({ cartTierDiscounts: [] }))
      expect(q.discount).toBe(0)
    })
  })

  it('total = subtotal - discount + deliveryFee for a realistic cart', () => {
    const q = computeQuote(
      [
        line({ productId: 'domates', unit: 'kg', unitPrice: 29.9, quantity: 2 }), // 59.8
        line({ productId: 'karpuz', unit: 'adet', unitPrice: 120, quantity: 1, weightPerUnitKg: 8 }), // 120
        line({ productId: 'maydanoz', unit: 'demet', unitPrice: 12.5, quantity: 3, weightPerUnitKg: 0.1 }), // 37.5
      ],
      DEFAULT_PRICING,
      { coupon: { code: 'P10', type: 'percent', value: 10 } },
    )
    expect(q.subtotal).toBe(217.3)
    expect(q.totalWeightKg).toBe(10.3)
    expect(q.vehicle).toBe('motor')
    expect(q.belowMinimum).toBe(true)
    expect(q.discount).toBe(21.73)
    expect(q.total).toBe(round2(217.3 - 21.73 + 39.9))
  })
})

describe('computeFinalTotal', () => {
  it('uses ordered quantity when nothing was re-weighed', () => {
    expect(
      computeFinalTotal([
        { quantity: 2, unitPrice: 30 },
        { quantity: 1, unitPrice: 15.5 },
      ]),
    ).toEqual({ subtotal: 75.5, discount: 0, total: 75.5 })
  })

  it('uses deliveredQty when provided (weighed at the door)', () => {
    const r = computeFinalTotal([{ quantity: 2, unitPrice: 30, deliveredQty: 2.15 }], 0, 39.9)
    expect(r.subtotal).toBe(64.5)
    expect(r.total).toBe(104.4)
  })

  it('a null deliveredQty falls back to quantity; 0 means none delivered', () => {
    expect(computeFinalTotal([{ quantity: 2, unitPrice: 30, deliveredQty: null }]).subtotal).toBe(60)
    expect(computeFinalTotal([{ quantity: 2, unitPrice: 30, deliveredQty: 0 }]).subtotal).toBe(0)
  })

  it('excludes removed lines', () => {
    const r = computeFinalTotal(
      [
        { quantity: 2, unitPrice: 30 },
        { quantity: 1, unitPrice: 100, removed: true },
        { quantity: 1, unitPrice: 10, removed: false },
      ],
      0,
      39.9,
    )
    expect(r.subtotal).toBe(70)
    expect(r.total).toBe(109.9)
  })

  it('keeps the discount but caps it at the new subtotal', () => {
    expect(computeFinalTotal([{ quantity: 1, unitPrice: 100 }], 20, 39.9)).toEqual({ subtotal: 100, discount: 20, total: 119.9 })
    const capped = computeFinalTotal([{ quantity: 1, unitPrice: 100, deliveredQty: 0.1 }], 20, 39.9)
    expect(capped).toEqual({ subtotal: 10, discount: 10, total: 39.9 })
  })

  it('clamps negative discount and delivery fee to 0', () => {
    expect(computeFinalTotal([{ quantity: 1, unitPrice: 100 }], -50, -10)).toEqual({ subtotal: 100, discount: 0, total: 100 })
  })

  it('accepts numeric strings (values coming from the DB)', () => {
    const items = [{ quantity: '2' as unknown as number, unitPrice: '12.5' as unknown as number, deliveredQty: '1.5' as unknown as number }]
    expect(computeFinalTotal(items).subtotal).toBe(18.75)
  })

  it('rounds each line and the totals to 2 decimals', () => {
    const r = computeFinalTotal([
      { quantity: 1, unitPrice: 33.33, deliveredQty: 1.237 }, // 41.229 → 41.23
      { quantity: 1, unitPrice: 9.99, deliveredQty: 0.333 }, // 3.32667 → 3.33
    ])
    expect(r.subtotal).toBe(44.56)
  })

  it('returns zeros when everything was removed', () => {
    expect(computeFinalTotal([{ quantity: 1, unitPrice: 50, removed: true }], 10, 39.9)).toEqual({
      subtotal: 0,
      discount: 0,
      total: 39.9,
    })
  })
})

describe('isInSeason', () => {
  const originalTz = process.env.TZ
  afterEach(() => {
    process.env.TZ = originalTz
  })

  it('returns false for empty / missing months', () => {
    expect(isInSeason(null)).toBe(false)
    expect(isInSeason(undefined)).toBe(false)
    expect(isInSeason([])).toBe(false)
  })

  it('matches the current month from string or number months', () => {
    const july = new Date(2026, 6, 15) // yerel saat
    expect(isInSeason(['6', '7', '8'], july)).toBe(true)
    expect(isInSeason([6, 7, 8], july)).toBe(true)
    expect(isInSeason(['1', '2'], july)).toBe(false)
  })

  it('handles January and December (1-based months)', () => {
    expect(isInSeason(['1'], new Date(2026, 0, 1))).toBe(true)
    expect(isInSeason(['12'], new Date(2026, 11, 31))).toBe(true)
    expect(isInSeason(['0'], new Date(2026, 0, 1))).toBe(false)
  })

  // Vercel UTC'de çalışır; ay başında 00:00–03:00 (TR) arası da Türkiye'deki ay kullanılmalı
  it('uses Turkey time on a UTC server at a month boundary', () => {
    process.env.TZ = 'UTC'
    // 2026-10-31 22:30 UTC = 2026-11-01 01:30 Türkiye → Kasım
    expect(isInSeason(['11'], new Date('2026-10-31T22:30:00Z'))).toBe(true)
  })
})
