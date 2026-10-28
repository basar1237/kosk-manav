// Ana sayfa orta bannerlarına (home_middle) stok fotoğraf yükler + metni kısaltır. REST API ile çalışır.
// Kullanım: node scripts/attach-banner-images.mjs https://site-adresi  (admin şifresi: ADMIN_PASSWORD env, varsayılan seed şifresi)
import fs from 'node:fs'
const B = process.argv[2] || 'http://localhost:3000'
const h = { Origin: B, 'Sec-Fetch-Site': 'same-origin' }
const credits = JSON.parse(fs.readFileSync('seed-images/credits.json', 'utf8'))
const login = await fetch(`${B}/api/users/login`, { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL || 'admin@koskmanav.com', password: process.env.ADMIN_PASSWORD || 'Kosk1234!' }) })
const { token } = await login.json()
const auth = { ...h, Authorization: `JWT ${token}` }
const SLIDES = [
  { key: 'banner-4', title: 'İlk siparişe %10 indirim', subtitle: 'Kod: HOSGELDIN', ctaLabel: 'Alışverişe Başla', link: '/urunler' },
  { key: 'banner-5', title: 'Sepette %10’a varan indirim', subtitle: '1500₺ üzeri %5 • 3000₺ üzeri %10', ctaLabel: 'Kampanyalar', link: '/kampanyalar' },
]
const res = await fetch(`${B}/api/banners?where[placement][equals]=home_middle&sort=sortOrder&limit=2&depth=0`, { headers: auth })
const { docs } = await res.json()
for (const [i, b] of docs.entries()) {
  const s = SLIDES[i]
  if (!s || b.image) continue
  const c = credits[s.key]
  const fd = new FormData()
  fd.append('file', new Blob([fs.readFileSync(`seed-images/${s.key}.jpg`)], { type: 'image/jpeg' }), `${s.key}.jpg`)
  fd.append('_payload', JSON.stringify({ alt: s.title, credit: { author: c.author?.slice(0, 200), license: c.license, sourceUrl: c.source } }))
  const up = await fetch(`${B}/api/media`, { method: 'POST', headers: auth, body: fd })
  const media = await up.json()
  if (!up.ok) { console.log('yükleme hatası', up.status, JSON.stringify(media).slice(0, 300)); continue }
  const { key, ...data } = s
  const pr = await fetch(`${B}/api/banners/${b.id}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, image: media.doc.id }) })
  console.log(pr.status, s.title)
}
