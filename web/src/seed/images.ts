// Stok görselleri (seed-images/) Media'ya yükleyip ürün/kategori/bannerlara bağlar.
// Idempotent: zaten görseli olan kayda dokunmaz. Çalıştırma: `pnpm seed:images` (Vercel'de BLOB token ile → Blob'a yüklenir)
import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

type Credit = { source: string; title: string; author: string; license: string }

const DIR = path.resolve(process.cwd(), 'seed-images')
const credits: Record<string, Credit> = JSON.parse(fs.readFileSync(path.join(DIR, 'credits.json'), 'utf8'))

async function upload(payload: Payload, key: string, alt: string) {
  const file = path.join(DIR, `${key}.jpg`)
  if (!fs.existsSync(file)) return null
  const c = credits[key]
  const doc = await payload.create({
    collection: 'media',
    data: { alt, credit: { author: c?.author?.slice(0, 200), license: c?.license, sourceUrl: c?.source } },
    filePath: file,
  })
  return doc.id
}

// Bannerlar: kısa metin + gerçek fotoğraf
const HERO = [
  { key: 'banner-1', title: 'Bugün tezgâhta ne varsa, kapında.', subtitle: 'Osmaniye Merkez • ~40 dk', ctaLabel: 'Alışverişe Başla', link: '/urunler' },
  { key: 'banner-2', title: 'Mevsimin en tazesi', subtitle: 'Nar, mandalina, hurma geldi', ctaLabel: 'Mevsimdekiler', link: '/mevsim-meyveleri' },
  { key: 'banner-3', title: 'Kasa kasa, araçla kapına', subtitle: 'Esnafa toplu alım fiyatı', ctaLabel: 'Toplu Sipariş', link: '/toplu-siparis' },
]

const MIDDLE = [
  { key: 'banner-4', title: 'İlk siparişe %10 indirim', subtitle: 'Kod: HOSGELDIN', ctaLabel: 'Alışverişe Başla', link: '/urunler' },
  { key: 'banner-5', title: 'Sepette %10’a varan indirim', subtitle: '1500₺ üzeri %5 • 3000₺ üzeri %10', ctaLabel: 'Kampanyalar', link: '/kampanyalar' },
]

async function run() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[images] ${m}`)

  const products = await payload.find({ collection: 'products', limit: 500, depth: 0, overrideAccess: true })
  for (const p of products.docs) {
    if (p.images?.length || !p.slug) continue
    const id = await upload(payload, p.slug, p.name)
    if (id) {
      await payload.update({ collection: 'products', id: p.id, data: { images: [id] } })
      log(`ürün: ${p.name}`)
    }
  }

  const categories = await payload.find({ collection: 'categories', limit: 100, depth: 0 })
  for (const c of categories.docs) {
    if (c.image || !c.slug) continue
    const id = await upload(payload, `cat-${c.slug}`, c.name)
    if (id) {
      await payload.update({ collection: 'categories', id: c.id, data: { image: id } })
      log(`kategori: ${c.name}`)
    }
  }

  const hero = await payload.find({ collection: 'banners', where: { placement: { equals: 'hero' } }, sort: 'sortOrder', limit: 3, depth: 0, overrideAccess: true })
  for (const [i, b] of hero.docs.entries()) {
    if (b.image || !HERO[i]) continue
    const h = HERO[i]
    const id = await upload(payload, h.key, h.title)
    if (id) {
      await payload.update({
        collection: 'banners',
        id: b.id,
        data: { image: id, title: h.title, subtitle: h.subtitle, ctaLabel: h.ctaLabel, link: h.link, bgColor: '#2f7d4c', textColor: '#ffffff' },
      })
      log(`banner: ${h.title}`)
    }
  }
  const middle = await payload.find({ collection: 'banners', where: { placement: { equals: 'home_middle' } }, sort: 'sortOrder', limit: 2, depth: 0, overrideAccess: true })
  for (const [i, b] of middle.docs.entries()) {
    if (b.image || !MIDDLE[i]) continue
    const { key, ...data } = MIDDLE[i]
    const id = await upload(payload, key, data.title)
    if (id) {
      await payload.update({ collection: 'banners', id: b.id, data: { ...data, image: id } })
      log(`banner: ${data.title}`)
    }
  }
  log('tamamlandı ✅')
  process.exit(0)
}

try {
  await run()
} catch (err) {
  console.error(err)
  process.exit(1)
}
