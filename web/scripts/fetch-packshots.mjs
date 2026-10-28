// Getir/Trendyol tarzı BEYAZ ZEMİNLİ ürün fotoğrafları (Wikimedia Commons, ticari kullanıma uygun lisanslar).
// Çıktı: seed-images/packshots/<slug>.(jpg|png) + packshots/credits.json
// Kullanım: node scripts/fetch-packshots.mjs [slug ...]
import fs from 'node:fs'
import path from 'node:path'
import { TERMS } from './stock-terms.mjs'

const OUT = path.resolve('seed-images/packshots')
const UA = 'kosk-manav-seed/1.0 (basaryldrm1237@gmail.com)'
const OK_LICENSE = /^(cc0|public domain|pd|cc by(-sa)? (2\.0|2\.5|3\.0|4\.0))/i
const WHITE = /white|isolated|cutout|cut[- ]out|transparent|on white|weiß|freigestellt|blanc/i
const BAD = /flower|blossom|bl[uü]te|plant|tree|field|seed|leaf beetle|insect|disease|illustration|drawing|painting|map|logo|icon|svg/i

const api = async (q) => {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=30&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=800&format=json`
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } })
      const j = await r.json()
      return Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index)
    } catch {
      await new Promise((r) => setTimeout(r, 1500))
    }
  }
  return []
}

async function pick(term) {
  const queries = [`${term} white background`, `${term} isolated`, `${term} transparent background`]
  for (const q of queries) {
    for (const p of await api(q)) {
      const ii = p.imageinfo?.[0]
      if (!ii || !/image\/(jpeg|png)/.test(ii.mime)) continue
      const lic = ii.extmetadata?.LicenseShortName?.value ?? ''
      if (!OK_LICENSE.test(lic)) continue
      if (BAD.test(p.title)) continue
      if (!WHITE.test(p.title) && ii.mime !== 'image/png') continue
      const ratio = ii.width / ii.height
      if (ii.width < 600 || ratio < 0.6 || ratio > 1.8) continue
      return { url: ii.thumburl, source: ii.descriptionurl, title: p.title.replace(/^File:/, ''), author: (ii.extmetadata?.Artist?.value ?? '').replace(/<[^>]+>/g, '').trim() || 'Bilinmiyor', license: lic, ext: ii.mime === 'image/png' ? 'png' : 'jpg' }
    }
  }
  return null
}

fs.mkdirSync(OUT, { recursive: true })
const cpath = path.join(OUT, 'credits.json')
const credits = fs.existsSync(cpath) ? JSON.parse(fs.readFileSync(cpath, 'utf8')) : {}
const only = process.argv.slice(2)
for (const [slug, term] of Object.entries(TERMS)) {
  if (slug.startsWith('cat-') || slug.startsWith('banner') || slug.startsWith('hdr')) continue
  if (only.length && !only.includes(slug)) continue
  if (!only.length && credits[slug]) continue
  const c = await pick(term.replace(/ (bunch|head|fruits?|market|crate|sack|heads|vegetable|herb|leaves|root|bulbs|pods|whole|jar|bowl)$/i, '').trim())
  if (!c) { console.log('YOK ', slug); continue }
  const img = await fetch(c.url, { headers: { 'User-Agent': UA } })
  for (const e of ['jpg', 'png']) fs.rmSync(path.join(OUT, `${slug}.${e}`), { force: true })
  fs.writeFileSync(path.join(OUT, `${slug}.${c.ext}`), Buffer.from(await img.arrayBuffer()))
  credits[slug] = c
  console.log('OK  ', slug.padEnd(26), c.license.padEnd(14), c.title.slice(0, 70))
  await new Promise((r) => setTimeout(r, 200))
}
fs.writeFileSync(cpath, JSON.stringify(credits, null, 2))
