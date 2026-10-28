// Elle seçilmiş Commons dosyalarını indirir: node scripts/_pin.mjs slug "Dosya adı.jpg" ...
import fs from 'node:fs'
const UA = 'kosk-manav-seed/1.0 (basaryldrm1237@gmail.com)'
const credits = JSON.parse(fs.readFileSync('seed-images/credits.json', 'utf8'))
const args = process.argv.slice(2)
for (let i = 0; i < args.length; i += 2) {
  const [slug, title] = [args[i], args[i + 1]]
  const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent('File:' + title)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${process.env.W || 900}&format=json`
  const j = await (await fetch(url, { headers: { 'User-Agent': UA } })).json()
  const p = Object.values(j.query.pages)[0]; const ii = p.imageinfo[0]
  const img = await fetch(ii.thumburl, { headers: { 'User-Agent': UA } })
  fs.writeFileSync(`seed-images/${slug}.jpg`, Buffer.from(await img.arrayBuffer()))
  credits[slug] = { url: ii.thumburl, source: ii.descriptionurl, title, author: (ii.extmetadata?.Artist?.value ?? '').replace(/<[^>]+>/g, '').trim() || 'Bilinmiyor', license: ii.extmetadata?.LicenseShortName?.value }
  console.log('OK', slug, credits[slug].license)
}
fs.writeFileSync('seed-images/credits.json', JSON.stringify(credits, null, 2))
