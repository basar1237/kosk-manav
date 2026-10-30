import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { clientIp, rateLimit } from '@/lib/rateLimit'

// Next 16: eski `middleware.ts` artık `proxy.ts`. Varsayılan olarak Node.js runtime'da
// çalışır (runtime ayarı bu dosyada verilemez) — bilerek edge'e alınmadı.
//
// Görevi: kötüye kullanıma açık API çağrılarına IP başına istek sınırı koymak.
// Endpoint kodlarına dokunmadan, istek Payload'a ulaşmadan önce 429 döner.
// Sınırlar IP başınadır; mobil operatörlerde (CGNAT) çok kullanıcı aynı IP'yi
// paylaşabildiği için değerler bilerek cömert tutuldu.

type Rule = {
  /** Sayaç kovası — aynı kovayı paylaşan yollar birlikte sayılır */
  bucket: string
  methods: string[]
  test: RegExp
  limit: number
  windowMs: number
  message: string
}

const MIN = 60_000

const RULES: Rule[] = [
  {
    bucket: 'checkout',
    methods: ['POST'],
    test: /^\/api\/orders\/checkout\/?$/,
    limit: 20,
    windowMs: 10 * MIN,
    message: 'Çok fazla sipariş denemesi yaptınız. Lütfen biraz sonra tekrar deneyin.',
  },
  {
    // Sepet önizlemesi her sepet değişiminde çağrılır — cömert
    bucket: 'quote',
    methods: ['POST'],
    test: /^\/api\/orders\/quote\/?$/,
    limit: 120,
    windowMs: MIN,
    message: 'Çok fazla istek gönderildi. Lütfen birkaç saniye sonra tekrar deneyin.',
  },
  {
    bucket: 'rate',
    methods: ['POST'],
    test: /^\/api\/orders\/rate\/?$/,
    limit: 10,
    windowMs: 10 * MIN,
    message: 'Çok fazla değerlendirme denemesi yaptınız. Lütfen biraz sonra tekrar deneyin.',
  },
  {
    // Takip sayfası 10-30 sn'de bir yeniler; kod tahmin etmeyi (enumeration) yavaşlatır
    bucket: 'track',
    methods: ['GET'],
    test: /^\/api\/orders\/track\/[^/]+\/?$/,
    limit: 90,
    windowMs: MIN,
    message: 'Çok fazla sorgu yaptınız. Lütfen biraz sonra tekrar deneyin.',
  },
  {
    bucket: 'login',
    methods: ['POST'],
    test: /^\/api\/(users|customers|couriers)\/login\/?$/,
    limit: 20,
    windowMs: 5 * MIN,
    message: 'Çok fazla giriş denemesi yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.',
  },
  {
    bucket: 'forgot-password',
    methods: ['POST'],
    test: /^\/api\/(users|customers|couriers)\/forgot-password\/?$/,
    limit: 10,
    windowMs: 15 * MIN,
    message: 'Çok fazla şifre sıfırlama isteği gönderdiniz. Lütfen biraz sonra tekrar deneyin.',
  },
  {
    bucket: 'reset-password',
    methods: ['POST'],
    test: /^\/api\/(users|customers|couriers)\/reset-password\/?$/,
    limit: 10,
    windowMs: 15 * MIN,
    message: 'Çok fazla şifre sıfırlama denemesi yaptınız. Lütfen biraz sonra tekrar deneyin.',
  },
  {
    // Üye olma (yönetim panelinden müşteri eklemek de buraya sayılır)
    bucket: 'signup',
    methods: ['POST'],
    test: /^\/api\/customers\/?$/,
    limit: 10,
    windowMs: 60 * MIN,
    message: 'Çok fazla kayıt denemesi yaptınız. Lütfen daha sonra tekrar deneyin.',
  },
  {
    bucket: 'contact',
    methods: ['POST'],
    test: /^\/api\/contact-messages\/?$/,
    limit: 5,
    windowMs: 10 * MIN,
    message: 'Çok fazla mesaj gönderdiniz. Lütfen biraz sonra tekrar deneyin ya da bizi telefonla arayın.',
  },
  {
    bucket: 'bulk',
    methods: ['POST'],
    test: /^\/api\/bulk-requests\/?$/,
    limit: 5,
    windowMs: 10 * MIN,
    message: 'Çok fazla talep gönderdiniz. Lütfen biraz sonra tekrar deneyin ya da bizi telefonla arayın.',
  },
  {
    // GraphQL üzerinden giriş/kayıt yapılarak REST sınırları atlanmasın (uygulamalar GraphQL kullanmıyor)
    bucket: 'graphql',
    methods: ['POST'],
    test: /^\/api\/graphql\/?$/,
    limit: 60,
    windowMs: MIN,
    message: 'Çok fazla istek gönderildi. Lütfen biraz sonra tekrar deneyin.',
  },
]

export async function proxy(request: NextRequest) {
  if (process.env.RATE_LIMIT_DISABLED === 'true') return NextResponse.next()

  const { pathname } = request.nextUrl
  const method = request.method.toUpperCase()
  const rule = RULES.find((r) => r.methods.includes(method) && r.test.test(pathname))
  if (!rule) return NextResponse.next()

  const ip = clientIp(request.headers)
  const res = await rateLimit(`${rule.bucket}:${ip}`, { limit: rule.limit, windowMs: rule.windowMs })

  const headers = {
    'X-RateLimit-Limit': String(res.limit),
    'X-RateLimit-Remaining': String(res.remaining),
    'X-RateLimit-Reset': String(Math.ceil(res.resetAt / 1000)),
  }

  if (!res.ok) {
    return NextResponse.json(
      { error: rule.message },
      { status: 429, headers: { ...headers, 'Retry-After': String(res.retryAfterSec), 'Cache-Control': 'no-store' } },
    )
  }

  const next = NextResponse.next()
  for (const [k, v] of Object.entries(headers)) next.headers.set(k, v)
  return next
}

// Dar eşleştirici: yalnızca yukarıdaki API yolları. Yönetim paneli, sayfalar ve statik
// dosyalar proxy'ye hiç uğramaz. (Değerler derleme anında statik okunur — sabit olmalı.)
// HTTP metodu matcher'da seçilemediği için ayrıca RULES içinde kontrol edilir.
export const config = {
  matcher: [
    '/api/orders/:action(checkout|quote|rate)',
    '/api/orders/track/:code',
    '/api/:collection(users|customers|couriers)/:action(login|forgot-password|reset-password)',
    '/api/:collection(customers|contact-messages|bulk-requests)',
    '/api/graphql',
  ],
}
