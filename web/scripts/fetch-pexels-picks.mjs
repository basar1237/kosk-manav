// scripts/pexels-picks.json içindeki elle seçilmiş Pexels fotoğraflarını indirir (kare, ~1000px).
// Kullanım: PEXELS_API_KEY=xxx node scripts/fetch-pexels-picks.mjs   → seed-images/pexels/<slug>.jpg + credits.json
import fs from 'node:fs'
import path from 'node:path'

const KEY = process.env.PEXELS_API_KEY
if (!KEY) throw new Error('PEXELS_API_KEY gerekli')
const picks = JSON.parse(fs.readFileSync('scripts/pexels-picks.json', 'utf8'))
const OUT = path.resolve('seed-images/pexels')
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
const credits = {}
for (const [slug, id] of Object.entries(picks)) {
  const p = await (await fetch(`https://api.pexels.com/v1/photos/${id}`, { headers: { Authorization: KEY } })).json()
  // Pexels CDN kırpma: kare, 1000px
  const img = await fetch(`${p.src.original}?auto=compress&cs=tinysrgb&fit=crop&w=1000&h=1000`)
  fs.writeFileSync(path.join(OUT, `${slug}.jpg`), Buffer.from(await img.arrayBuffer()))
  credits[slug] = { source: p.url, author: p.photographer, license: 'Pexels License', title: p.alt }
  console.log('OK', slug)
}
fs.writeFileSync(path.join(OUT, 'credits.json'), JSON.stringify(credits, null, 2))
