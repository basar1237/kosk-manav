// Ürün fotoğraflarını verilen klasördeki yeni stok görsellerle değiştirir (REST API — lokal veya canlı).
// Kullanım: node scripts/replace-product-images.mjs <site-adresi> <klasör>   ör: https://kosk-manav.vercel.app seed-images/pexels
// Klasörde <slug>.jpg|png ve credits.json beklenir. Admin: ADMIN_EMAIL / ADMIN_PASSWORD env.
import fs from 'node:fs'
import path from 'node:path'

const [B = 'http://localhost:3000', DIR = 'seed-images/pexels'] = process.argv.slice(2)
const h = { Origin: B, 'Sec-Fetch-Site': 'same-origin' }
const credits = JSON.parse(fs.readFileSync(path.join(DIR, 'credits.json'), 'utf8'))
const login = await fetch(`${B}/api/users/login`, {
  method: 'POST',
  headers: { ...h, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: process.env.ADMIN_EMAIL || 'admin@koskmanav.com', password: process.env.ADMIN_PASSWORD || 'Kosk1234!' }),
})
const { token } = await login.json()
if (!token) throw new Error('Admin girişi başarısız')
const auth = { ...h, Authorization: `JWT ${token}` }

const { docs } = await (await fetch(`${B}/api/products?limit=500&depth=0`, { headers: auth })).json()
let n = 0
for (const p of docs) {
  const file = ['jpg', 'png'].map((e) => path.join(DIR, `${p.slug}.${e}`)).find((f) => fs.existsSync(f))
  const c = credits[p.slug]
  if (!file || !c) continue
  const fd = new FormData()
  const ext = path.extname(file).slice(1)
  fd.append('file', new Blob([fs.readFileSync(file)], { type: ext === 'png' ? 'image/png' : 'image/jpeg' }), `${p.slug}-${Date.now().toString(36)}.${ext}`)
  fd.append('_payload', JSON.stringify({ alt: p.name, credit: { author: c.author?.slice(0, 200), license: c.license, sourceUrl: c.source } }))
  const up = await fetch(`${B}/api/media`, { method: 'POST', headers: auth, body: fd })
  const media = await up.json()
  if (!up.ok) {
    console.log('HATA', p.slug, up.status, JSON.stringify(media).slice(0, 200))
    continue
  }
  const r = await fetch(`${B}/api/products/${p.id}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ images: [media.doc.id] }) })
  console.log(r.status, p.name)
  n++
}
console.log(`${n} ürünün fotoğrafı değişti`)
