// Basit istek sınırlayıcı (rate limit) — sabit pencere (fixed window) sayacı.
//
// ÖNEMLİ: Sayaçlar süreç belleğinde tutulur. Vercel'de (Fluid Compute) bellek
// örnek (instance) başınadır: aynı IP farklı örneklere düşerse sayaçlar ayrı
// tutulur, soğuk başlangıçta sıfırlanır. Yani bu "en iyi çaba" (best-effort) bir
// korumadır; kaba kuvvet / spam'i ciddi ölçüde yavaşlatır ama kesin garanti vermez.
//
// İleride Upstash Redis / Vercel KV benzeri paylaşımlı bir depo eklendiğinde
// yalnızca `rateLimit` fonksiyonunun içi değiştirilir; imza (async, aynı girdi /
// çıktı) bilerek korunuyor, çağıran kod (proxy.ts) dokunulmadan kalır.
// Örn. @upstash/ratelimit: `Ratelimit.fixedWindow(limit, `${windowMs} ms`)`.

export type RateLimitOptions = {
  /** Pencere içinde izin verilen en fazla istek */
  limit: number
  /** Pencere süresi (ms) */
  windowMs: number
}

export type RateLimitResult = {
  ok: boolean
  limit: number
  remaining: number
  /** Pencerenin sıfırlanacağı an (epoch ms) */
  resetAt: number
  /** Sınır aşıldıysa kaç saniye sonra tekrar denenebilir */
  retryAfterSec: number
}

type Bucket = { count: number; resetAt: number }

// Geliştirmede HMR modülü yeniden yüklese de sayaçlar kaybolmasın diye globalThis'te tutulur
const g = globalThis as typeof globalThis & { __koskRateLimitStore?: Map<string, Bucket> }
const store: Map<string, Bucket> = (g.__koskRateLimitStore ??= new Map())

// Bellek şişmesin: belli aralıklarla süresi dolmuş kayıtları temizle, üst sınırı aşarsa en eskileri at
const MAX_KEYS = 50_000
const SWEEP_EVERY = 500
let calls = 0

function sweep(now: number) {
  for (const [k, b] of store) if (b.resetAt <= now) store.delete(k)
  if (store.size > MAX_KEYS) {
    // Map ekleme sırasını korur: ilk kayıtlar en eskiler
    let extra = store.size - MAX_KEYS
    for (const k of store.keys()) {
      if (extra-- <= 0) break
      store.delete(k)
    }
  }
}

/**
 * `key` için bir istek sayar ve sınırın aşılıp aşılmadığını döner.
 * Bilerek async: paylaşımlı (ağ üzerinden) bir depoya geçişte imza değişmesin.
 */
export async function rateLimit(key: string, { limit, windowMs }: RateLimitOptions): Promise<RateLimitResult> {
  const now = Date.now()
  if (++calls % SWEEP_EVERY === 0) sweep(now)

  let b = store.get(key)
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs }
    store.delete(key) // yeniden eklensin ki Map sırası "en yeni" olsun
    store.set(key, b)
  }
  b.count++

  const ok = b.count <= limit
  return {
    ok,
    limit,
    remaining: Math.max(0, limit - b.count),
    resetAt: b.resetAt,
    retryAfterSec: ok ? 0 : Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  }
}

/**
 * İstemci IP'si. Vercel `x-real-ip` / `x-forwarded-for` başlıklarını kendisi yazar
 * (istemcinin gönderdiğini ezer), bu yüzden orada güvenilirdir. Vercel dışında, önünde
 * güvenilir bir ters vekil (reverse proxy) yoksa bu başlıklar taklit edilebilir.
 */
export function clientIp(headers: Headers): string {
  const real = headers.get('x-real-ip')?.trim()
  if (real) return real
  const fwd = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (fwd) return fwd
  return 'unknown'
}
