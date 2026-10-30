// Bannerlara stok fotoğraf yükler ve metinlerini kısa tutar (REST API ile; lokal veya canlı).
// Kullanım: node scripts/attach-banner-images.mjs <site-adresi> [--force]
//   --force: mevcut görseli olan bannerların görselini de yeniden yükler
// Admin bilgisi: ADMIN_EMAIL / ADMIN_PASSWORD env (varsayılan: seed admin)
import fs from 'node:fs'
const B = process.argv[2] || 'http://localhost:3000'
const force = process.argv.includes('--force')
const h = { Origin: B, 'Sec-Fetch-Site': 'same-origin' }
const credits = JSON.parse(fs.readFileSync('seed-images/credits.json', 'utf8'))
const login = await fetch(`${B}/api/users/login`, { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL || 'admin@koskmanav.com', password: process.env.ADMIN_PASSWORD || 'Kosk1234!' }) })
const { token } = await login.json()
const auth = { ...h, Authorization: `JWT ${token}` }
const SLIDES = {
  hero: [
    { key: 'banner-1', title: 'Bugün tezgâhta ne varsa, kapında.', subtitle: 'Osmaniye Merkez • ~40 dk', ctaLabel: 'Alışverişe Başla', link: '/urunler' },
    { key: 'banner-2', title: 'Mevsimin en tazesi', subtitle: 'Nar, mandalina, hurma geldi', ctaLabel: 'Mevsimdekiler', link: '/mevsim-meyveleri' },
    { key: 'banner-3', title: 'Kasa kasa, araçla kapına', subtitle: 'Esnafa toplu alım fiyatı', ctaLabel: 'Toplu Sipariş', link: '/toplu-siparis' },
  ],
  home_middle: [
    { key: 'banner-4', title: 'İlk siparişe %10 indirim', subtitle: 'Kod: HOSGELDIN', ctaLabel: 'Alışverişe Başla', link: '/urunler' },
    { key: 'banner-5', title: 'Sepette %10’a varan indirim', subtitle: '1500₺ üzeri %5 • 3000₺ üzeri %10', ctaLabel: 'Kampanyalar', link: '/kampanyalar' },
  ],
}
for (const [placement, slides] of Object.entries(SLIDES)) {
  const res = await fetch(`${B}/api/banners?where[placement][equals]=${placement}&sort=sortOrder&limit=${slides.length}&depth=0`, { headers: auth })
  const { docs } = await res.json()
  for (const [i, b] of docs.entries()) {
    const s = slides[i]
    if (!s || (b.image && !force)) continue
    const c = credits[s.key]
    const fd = new FormData()
    // Benzersiz dosya adı: depoda eski aynı adlı dosyayla çakışmasın
    fd.append('file', new Blob([fs.readFileSync(`seed-images/${s.key}.jpg`)], { type: 'image/jpeg' }), `${s.key}-${Date.now().toString(36)}.jpg`)
    fd.append('_payload', JSON.stringify({ alt: s.title, credit: { author: c.author?.slice(0, 200), license: c.license, sourceUrl: c.source } }))
    const up = await fetch(`${B}/api/media`, { method: 'POST', headers: auth, body: fd })
    const media = await up.json()
    if (!up.ok) { console.log('yükleme hatası', up.status, JSON.stringify(media).slice(0, 300)); continue }
    const { key: _key, ...data } = s
    const pr = await fetch(`${B}/api/banners/${b.id}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, image: media.doc.id }) })
    console.log(pr.status, placement, s.title, '->', media.doc.filename)
  }
}
