import { randomInt } from 'crypto'

import { turkeyParts } from '../shared/schedule'

// Karışmayan harf/rakamlar (0/O, 1/I yok)
const TRACK_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Rastgele takip kodu (kriptografik) — 8 hane ≈ 10^12 olasılık */
export const randomTrackingCode = (n = 8) => Array.from({ length: n }, () => TRACK_ALPHABET[randomInt(TRACK_ALPHABET.length)]).join('')

/** KM{yymmdd}-{6 hane}, Türkiye tarihiyle */
export const randomOrderNumber = (now = new Date()) => `KM${turkeyParts(now).ymd.slice(2).replace(/-/g, '')}-${randomInt(100000, 1000000)}`

// Sipariş no / takip kodu çakışması mı? (DB adaptörü unique ihlalini ValidationError{ errors: [{ path }] } olarak fırlatır)
export const isCodeCollision = (err: unknown) => {
  const errors = (err as { data?: { errors?: { path?: string }[] } } | null)?.data?.errors
  return Array.isArray(errors) && errors.some((e) => e.path === 'orderNumber' || e.path === 'trackingCode')
}

/** Çakışmada yeni kodlarla yeniden dener (her denemede yeni orderNumber + trackingCode) */
export async function withUniqueOrderCodes<T>(create: (codes: { orderNumber: string; trackingCode: string }) => Promise<T>, tries = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await create({ orderNumber: randomOrderNumber(), trackingCode: randomTrackingCode() })
    } catch (err) {
      if (i >= tries || !isCodeCollision(err)) throw err
    }
  }
}
