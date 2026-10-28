// Wikimedia Commons'tan ticari kullanıma uygun (CC0 / Kamu malı / CC BY / CC BY-SA) gerçek ürün fotoğrafları indirir.
// Çıktı: seed-images/<slug>.jpg + seed-images/credits.json (atıf bilgisi — /gorsel-kaynaklari sayfasında gösterilir)
// Kullanım: node scripts/fetch-stock-images.mjs  (zaten inmiş görselleri atlar)
import fs from 'node:fs'
import path from 'node:path'

const OUT = path.resolve('seed-images')
const UA = 'kosk-manav-seed/1.0 (basaryldrm1237@gmail.com)'
const OK_LICENSE = /^(cc0|public domain|pd|cc by(-sa)? (2\.0|2\.5|3\.0|4\.0))/i

// slug → arama terimi (İngilizce sonuç kalitesi daha iyi)
export const TERMS = {
  domates: 'tomatoes', 'salkim-domates': 'vine tomatoes', salatalik: 'cucumbers', 'sivri-biber': 'green peppers market',
  'kapya-biber': 'red bell peppers', patlican: 'eggplants aubergines', kabak: 'zucchini', patates: 'potatoes tubers',
  'kuru-sogan': 'onions', havuc: 'carrots bunch', sarimsak: 'garlic bulbs', 'taze-fasulye': 'green beans pods', brokoli: 'broccoli head', karnabahar: 'cauliflower head', 'beyaz-lahana': 'white cabbage heads', pirasa: 'leeks vegetable', kereviz: 'celeriac root', 'kirmizi-turp': 'radishes bunch', 'kultur-mantari': 'white button mushrooms',
  'muz-yerli': 'bananas', 'elma-starking': 'red apples', portakal: 'orange fruits citrus', mandalina: 'mandarin oranges fruits',
  limon: 'lemons', armut: 'pears fruit', uzum: 'grapes', nar: 'pomegranates', kivi: 'kiwifruit',
  karpuz: 'watermelon', kavun: 'melon cantaloupe', cilek: 'strawberries', kiraz: 'cherries fruits', seftali: 'peach fruits',
  ayva: 'quince fruits', 'hurma-trabzon': 'persimmons', maydanoz: 'parsley bunch', dereotu: 'dill leaves herb', 'taze-nane': 'spearmint leaves',
  roka: 'eruca sativa leaves', marul: 'lettuce', 'taze-sogan': 'spring onions', ispanak: 'spinach leaves vegetable',
  'domates-kasasi-15-kg': 'tomatoes crate', 'patates-cuvali-25-kg': 'potatoes sacks market', 'sogan-cuvali-20-kg': 'onions sack market',
  'salatalik-kasasi-10-kg': 'cucumbers crate', 'portakal-kasasi-18-kg': 'oranges crate', 'karpuz-butun-8-kg': 'whole watermelons',
  'siyah-zeytin-gemlik': 'black olives bowl', 'koy-yumurtasi-30lu': 'brown eggs', 'cicek-bali-850-g': 'honey jar', 'ceviz-ici': 'walnuts',
  'osmaniye-yer-fistigi': 'peanuts',
  // kategoriler + bannerlar
  'cat-sebzeler': 'vegetables market stall', 'cat-meyveler': 'fruit stall market', 'cat-mevsim-meyveleri': 'watermelons melons market',
  'cat-yesillikler': 'fresh herbs bunches', 'cat-toplu-alim-kasa': 'vegetable crates market', 'cat-kuru-gida-kahvaltilik': 'olives market stall',
  'banner-1': 'greengrocer vegetables display', 'banner-2': 'oranges market stall', 'banner-3': 'vegetable crates wholesale market',
}

const api = async (q) => {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=15&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=900&format=json`
  const r = await fetch(url, { headers: { 'User-Agent': UA } })
  const j = await r.json()
  return Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index)
}

const strip = (s = '') => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

async function pick(term) {
  // Önce "Quality image" şablonlu (topluluk onaylı kaliteli) fotoğraflar, yoksa genel arama
  for (const q of [`${term} hastemplate:"Quality image" filetype:bitmap`, `${term} filetype:bitmap`]) {
    const pages = await api(q)
    for (const p of pages) {
      const ii = p.imageinfo?.[0]
      if (!ii || ii.mime !== 'image/jpeg') continue
      const lic = ii.extmetadata?.LicenseShortName?.value ?? ''
      if (!OK_LICENSE.test(lic)) continue
      if (/flower|blossom|bl[uü]te|bloom|spider|insect|butterfly|race|refrigerator|tree|plant|field|seedling|leaf beetle/i.test(p.title)) continue
      const ratio = ii.width / ii.height
      if (ii.width < 900 || ratio < 0.66 || ratio > 1.8) continue
      return {
        url: ii.thumburl,
        source: ii.descriptionurl,
        title: p.title.replace(/^File:/, ''),
        author: strip(ii.extmetadata?.Artist?.value) || 'Bilinmiyor',
        license: lic,
      }
    }
  }
  return null
}

fs.mkdirSync(OUT, { recursive: true })
const creditsPath = path.join(OUT, 'credits.json')
const credits = fs.existsSync(creditsPath) ? JSON.parse(fs.readFileSync(creditsPath, 'utf8')) : {}
const only = process.argv.slice(2)
for (const [slug, term] of Object.entries(TERMS)) {
  if (only.length && !only.includes(slug)) continue
  const file = path.join(OUT, `${slug}.jpg`)
  if (fs.existsSync(file) && credits[slug] && !only.length) continue
  try {
    const c = await pick(term)
    if (!c) {
      console.log('YOK ', slug, term)
      continue
    }
    const img = await fetch(c.url, { headers: { 'User-Agent': UA } })
    if (!img.ok) throw new Error(`HTTP ${img.status}`)
    fs.writeFileSync(file, Buffer.from(await img.arrayBuffer()))
    credits[slug] = c
    console.log('OK  ', slug.padEnd(28), c.license.padEnd(14), c.title.slice(0, 60))
  } catch (e) {
    console.log('HATA', slug, e.message)
  }
  await new Promise((r) => setTimeout(r, 250))
}
fs.writeFileSync(creditsPath, JSON.stringify(credits, null, 2))
