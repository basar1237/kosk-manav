// Misafir doğrulaması: telefonun son 4 hanesi (sipariş no ile takip + değerlendirme).
// 4 hane kaba kuvvete açık → sipariş başına başarısız deneme sınırı (sunucu örneği başına bellek içi).

const WINDOW_MS = 15 * 60_000
const MAX_FAILS = 8
const fails = new Map<string, { n: number; until: number }>()

const digits = (p: string) => p.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '')

export type Last4Result = 'ok' | 'mismatch' | 'locked'

/** key: sipariş id'si veya (sipariş yoksa) girilen kod — yok/yanlış ayrımı dışarı sızmaz */
export function verifyPhoneLast4(key: string, phone: string | null | undefined, input: unknown): Last4Result {
  const now = Date.now()
  const f = fails.get(key)
  if (f && f.until > now && f.n >= MAX_FAILS) return 'locked'
  const last4 = String(input ?? '').replace(/\D/g, '')
  if (phone && last4.length === 4 && digits(phone).endsWith(last4)) {
    fails.delete(key)
    return 'ok'
  }
  const prev = f && f.until > now ? f.n : 0
  fails.set(key, { n: prev + 1, until: now + WINDOW_MS })
  if (fails.size > 5000) for (const [k, v] of fails) if (v.until <= now) fails.delete(k)
  return 'mismatch'
}
