// Pexels'ten profesyonel stok ürün fotoğrafları (ücretsiz, ticari kullanım serbest, atıf zorunlu değil).
// Getir/Trendyol gibi BEYAZ ZEMİNLİ, tek tip görünüm için önce "on white background" aranır.
// Kullanım: PEXELS_API_KEY=xxx node scripts/fetch-pexels.mjs [slug ...]
// Çıktı: seed-images/pexels/<slug>.jpg + seed-images/pexels/credits.json
import fs from 'node:fs'
import path from 'node:path'

import { TERMS } from './stock-terms.mjs'

const KEY = process.env.PEXELS_API_KEY
if (!KEY) {
  console.error('PEXELS_API_KEY gerekli (https://www.pexels.com/api/ — ücretsiz)')
  process.exit(1)
}
const OUT = path.resolve('seed-images/pexels')
fs.mkdirSync(OUT, { recursive: true })
const cpath = path.join(OUT, 'credits.json')
const credits = fs.existsSync(cpath) ? JSON.parse(fs.readFileSync(cpath, 'utf8')) : {}

// Terimi sadeleştir (pazar, kasa vb. ekleri at) — ürün tekil görünsün
const clean = (t) => t.replace(/\b(market|stall|crate|sack|sacks|bunch|heads?|fruits?|vegetables?|herb|leaves|root|bulbs|pods|whole|jar|bowl|pile|display|wholesale)\b/gi, '').replace(/\s+/g, ' ').trim()

async function search(query) {
  const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=15&orientation=square`, { headers: { Authorization: KEY } })
  if (!r.ok) throw new Error(`Pexels ${r.status}`)
  return (await r.json()).photos ?? []
}

const only = process.argv.slice(2)
for (const [slug, term] of Object.entries(TERMS)) {
  if (/^(cat-|banner|hdr)/.test(slug)) continue
  if (only.length ? !only.includes(slug) : credits[slug]) continue
  const base = clean(term)
  let photo = null
  for (const q of [`${base} on white background`, `${base} isolated white`, base]) {
    const photos = await search(q)
    photo = photos.find((p) => p.width >= 1000) ?? null
    if (photo) break
  }
  if (!photo) {
    console.log('YOK ', slug, base)
    continue
  }
  const img = await fetch(photo.src.large2x ?? photo.src.large)
  fs.writeFileSync(path.join(OUT, `${slug}.jpg`), Buffer.from(await img.arrayBuffer()))
  credits[slug] = { source: photo.url, author: photo.photographer, license: 'Pexels License', title: photo.alt || base }
  console.log('OK  ', slug.padEnd(26), `${photo.photographer} — ${photo.alt}`.slice(0, 80))
  await new Promise((r) => setTimeout(r, 250))
}
fs.writeFileSync(cpath, JSON.stringify(credits, null, 2))
