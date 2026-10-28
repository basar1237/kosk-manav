// Kategori ve banner görsellerini Pexels'ten (scripts/pexels-content.json) indirip siteye yükler.
// Kullanım: PEXELS_API_KEY=xxx node scripts/replace-content-images.mjs <site-adresi>   (ADMIN_EMAIL / ADMIN_PASSWORD env)
import fs from 'node:fs'

const KEY = process.env.PEXELS_API_KEY
if (!KEY) throw new Error('PEXELS_API_KEY gerekli')
const B = process.argv[2] || 'http://localhost:3000'
// İsteğe bağlı: sadece verilen kategori slug'ları / banner başlıkları (virgülle)
const only = process.argv[3] ? process.argv[3].split(',') : null
const map = JSON.parse(fs.readFileSync('scripts/pexels-content.json', 'utf8'))
const h = { Origin: B, 'Sec-Fetch-Site': 'same-origin' }
const { token } = await (await fetch(`${B}/api/users/login`, { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL || 'admin@koskmanav.com', password: process.env.ADMIN_PASSWORD || 'Kosk1234!' }) })).json()
if (!token) throw new Error('Admin girişi başarısız')
const auth = { ...h, Authorization: `JWT ${token}` }

async function uploadPexels(id, name, w, hgt) {
  const p = await (await fetch(`https://api.pexels.com/v1/photos/${id}`, { headers: { Authorization: KEY } })).json()
  const buf = Buffer.from(await (await fetch(`${p.src.original}?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${hgt}`)).arrayBuffer())
  const fd = new FormData()
  fd.append('file', new Blob([buf], { type: 'image/jpeg' }), `${name}-${Date.now().toString(36)}.jpg`)
  fd.append('_payload', JSON.stringify({ alt: p.alt || name, credit: { author: p.photographer, license: 'Pexels License', sourceUrl: p.url } }))
  const up = await fetch(`${B}/api/media`, { method: 'POST', headers: auth, body: fd })
  const j = await up.json()
  if (!up.ok) throw new Error(`${name}: ${up.status} ${JSON.stringify(j).slice(0, 150)}`)
  return j.doc.id
}

const cats = (await (await fetch(`${B}/api/categories?limit=100&depth=0`, { headers: auth })).json()).docs
for (const [slug, id] of Object.entries(map.categories)) {
  const c = cats.find((x) => x.slug === slug)
  if (!c || (only && !only.includes(slug))) continue
  const mid = await uploadPexels(id, `cat-${slug}`, 900, 900)
  console.log((await fetch(`${B}/api/categories/${c.id}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ image: mid }) })).status, 'kategori', c.name)
}
const banners = (await (await fetch(`${B}/api/banners?limit=50&depth=0`, { headers: auth })).json()).docs
for (const [title, id] of Object.entries(map.banners)) {
  const b = banners.find((x) => x.title === title)
  if (!b || (only && !only.includes(title))) continue
  const [w, hgt] = b.placement === 'hero' ? [1800, 760] : [1000, 520]
  const mid = await uploadPexels(id, `banner-${b.id}`, w, hgt)
  console.log((await fetch(`${B}/api/banners/${b.id}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ image: mid }) })).status, 'banner', title)
}
