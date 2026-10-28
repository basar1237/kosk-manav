// Örnek veri: `pnpm seed` — idempotent (varsa atlar). Gerçek ürün/fiyatlar CMS'ten düzenlenir.
import config from '@payload-config'
import { getPayload } from 'payload'

import { slugify } from '../lib/slug'

type P = {
  name: string
  price: number
  unit: 'kg' | 'adet' | 'demet' | 'kasa' | 'paket'
  emoji: string
  compareAtPrice?: number
  weightPerUnitKg?: number
  seasonMonths?: number[]
  featured?: boolean
  badge?: string
  bulk?: [number, number][]
  description?: string
}

const CATEGORIES: { name: string; emoji: string; color: string; products: P[] }[] = [
  {
    name: 'Sebzeler',
    emoji: '🥕',
    color: '#edfaf0',
    products: [
      { name: 'Domates', price: 34.9, unit: 'kg', emoji: '🍅', featured: true, badge: 'Yerli', bulk: [[10, 29.9], [20, 27.5]], description: 'Osmaniye ovasından günlük toplanan, sulu ve aromalı sofralık domates.' },
      { name: 'Salkım Domates', price: 49.9, unit: 'kg', emoji: '🍅', compareAtPrice: 59.9 },
      { name: 'Salatalık', price: 29.9, unit: 'kg', emoji: '🥒', featured: true, bulk: [[10, 24.9]] },
      { name: 'Sivri Biber', price: 59.9, unit: 'kg', emoji: '🌶️', featured: true },
      { name: 'Kapya Biber', price: 64.9, unit: 'kg', emoji: '🫑' },
      { name: 'Patlıcan', price: 39.9, unit: 'kg', emoji: '🍆', seasonMonths: [6, 7, 8, 9] },
      { name: 'Kabak', price: 32.9, unit: 'kg', emoji: '🥒' },
      { name: 'Patates', price: 22.9, unit: 'kg', emoji: '🥔', featured: true, bulk: [[10, 19.9], [25, 17.9]] },
      { name: 'Kuru Soğan', price: 19.9, unit: 'kg', emoji: '🧅', bulk: [[10, 16.9], [25, 14.9]] },
      { name: 'Havuç', price: 24.9, unit: 'kg', emoji: '🥕' },
      { name: 'Sarımsak', price: 39.9, unit: 'paket', emoji: '🧄', weightPerUnitKg: 0.25 },
      { name: 'Taze Fasulye', price: 69.9, unit: 'kg', emoji: '🫛', seasonMonths: [5, 6, 7, 8] },
      { name: 'Brokoli', price: 54.9, unit: 'adet', emoji: '🥦', weightPerUnitKg: 0.5 },
      { name: 'Karnabahar', price: 44.9, unit: 'adet', emoji: '🥦', weightPerUnitKg: 1.2, seasonMonths: [10, 11, 12, 1, 2, 3], featured: true, badge: 'Mevsim' },
      { name: 'Beyaz Lahana', price: 19.9, unit: 'kg', emoji: '🥬', seasonMonths: [10, 11, 12, 1, 2, 3] },
      { name: 'Pırasa', price: 29.9, unit: 'kg', emoji: '🥬', seasonMonths: [10, 11, 12, 1, 2, 3] },
      { name: 'Kereviz', price: 34.9, unit: 'kg', emoji: '🥔', seasonMonths: [10, 11, 12, 1, 2] },
      { name: 'Kırmızı Turp', price: 14.9, unit: 'demet', emoji: '🔴', weightPerUnitKg: 0.3 },
      { name: 'Kültür Mantarı', price: 59.9, unit: 'paket', emoji: '🍄', weightPerUnitKg: 0.4 },
    ],
  },
  {
    name: 'Meyveler',
    emoji: '🍎',
    color: '#fff4e6',
    products: [
      { name: 'Muz (Yerli)', price: 69.9, unit: 'kg', emoji: '🍌', featured: true, badge: 'Anamur' },
      { name: 'Elma (Starking)', price: 39.9, unit: 'kg', emoji: '🍎', bulk: [[10, 34.9]] },
      { name: 'Portakal', price: 29.9, unit: 'kg', emoji: '🍊', featured: true, seasonMonths: [11, 12, 1, 2, 3], bulk: [[10, 24.9]] },
      { name: 'Mandalina', price: 34.9, unit: 'kg', emoji: '🍊', seasonMonths: [10, 11, 12, 1, 2] },
      { name: 'Limon', price: 39.9, unit: 'kg', emoji: '🍋' },
      { name: 'Armut', price: 49.9, unit: 'kg', emoji: '🍐', seasonMonths: [8, 9, 10, 11] },
      { name: 'Üzüm', price: 59.9, unit: 'kg', emoji: '🍇', seasonMonths: [7, 8, 9, 10] },
      { name: 'Nar', price: 44.9, unit: 'kg', emoji: '🔴', seasonMonths: [9, 10, 11, 12], badge: 'Mevsim' },
      { name: 'Kivi', price: 79.9, unit: 'kg', emoji: '🥝', seasonMonths: [10, 11, 12, 1, 2, 3] },
    ],
  },
  {
    name: 'Mevsim Meyveleri',
    emoji: '🍉',
    color: '#ffe3e3',
    products: [
      { name: 'Karpuz', price: 14.9, unit: 'kg', emoji: '🍉', featured: true, seasonMonths: [6, 7, 8, 9], badge: 'Mevsim', description: 'Çukurova karpuzu — kesip kontrol edilerek gönderilir.' },
      { name: 'Kavun', price: 24.9, unit: 'kg', emoji: '🍈', featured: true, seasonMonths: [6, 7, 8, 9], badge: 'Mevsim' },
      { name: 'Çilek', price: 89.9, unit: 'kg', emoji: '🍓', seasonMonths: [4, 5, 6], compareAtPrice: 109.9 },
      { name: 'Kiraz', price: 119.9, unit: 'kg', emoji: '🍒', seasonMonths: [5, 6, 7] },
      { name: 'Şeftali', price: 59.9, unit: 'kg', emoji: '🍑', seasonMonths: [6, 7, 8] },
      { name: 'Ayva', price: 39.9, unit: 'kg', emoji: '🍐', seasonMonths: [10, 11, 12], badge: 'Mevsim' },
      { name: 'Hurma (Trabzon)', price: 49.9, unit: 'kg', emoji: '🟠', seasonMonths: [10, 11, 12] },
    ],
  },
  {
    name: 'Yeşillikler',
    emoji: '🥬',
    color: '#ebfbee',
    products: [
      { name: 'Maydanoz', price: 12.9, unit: 'demet', emoji: '🌿', weightPerUnitKg: 0.15, featured: true },
      { name: 'Dereotu', price: 12.9, unit: 'demet', emoji: '🌿', weightPerUnitKg: 0.15 },
      { name: 'Taze Nane', price: 12.9, unit: 'demet', emoji: '🌱', weightPerUnitKg: 0.1 },
      { name: 'Roka', price: 14.9, unit: 'demet', emoji: '🥬', weightPerUnitKg: 0.15 },
      { name: 'Marul', price: 24.9, unit: 'adet', emoji: '🥬', weightPerUnitKg: 0.5 },
      { name: 'Taze Soğan', price: 14.9, unit: 'demet', emoji: '🧅', weightPerUnitKg: 0.2 },
      { name: 'Ispanak', price: 44.9, unit: 'kg', emoji: '🥬', seasonMonths: [10, 11, 12, 1, 2, 3] },
    ],
  },
  {
    name: 'Toplu Alım (Kasa)',
    emoji: '📦',
    color: '#e7f5ff',
    products: [
      { name: 'Domates Kasası (~15 kg)', price: 429, unit: 'kasa', emoji: '🍅', weightPerUnitKg: 15, badge: 'Esnafa', bulk: [[3, 399]] },
      { name: 'Patates Çuvalı (25 kg)', price: 449, unit: 'kasa', emoji: '🥔', weightPerUnitKg: 25, badge: 'Esnafa', bulk: [[3, 419]] },
      { name: 'Soğan Çuvalı (20 kg)', price: 299, unit: 'kasa', emoji: '🧅', weightPerUnitKg: 20, badge: 'Esnafa' },
      { name: 'Salatalık Kasası (~10 kg)', price: 239, unit: 'kasa', emoji: '🥒', weightPerUnitKg: 10 },
      { name: 'Portakal Kasası (~18 kg)', price: 449, unit: 'kasa', emoji: '🍊', weightPerUnitKg: 18, seasonMonths: [11, 12, 1, 2, 3] },
      { name: 'Karpuz (Bütün, ~8 kg)', price: 109, unit: 'adet', emoji: '🍉', weightPerUnitKg: 8, seasonMonths: [6, 7, 8, 9] },
    ],
  },
  {
    name: 'Kuru Gıda & Kahvaltılık',
    emoji: '🫒',
    color: '#f3f0ff',
    products: [
      { name: 'Siyah Zeytin (Gemlik)', price: 189, unit: 'kg', emoji: '🫒' },
      { name: 'Köy Yumurtası (30lu)', price: 189, unit: 'paket', emoji: '🥚', weightPerUnitKg: 2, featured: true },
      { name: 'Çiçek Balı (850 g)', price: 349, unit: 'adet', emoji: '🍯', weightPerUnitKg: 0.9 },
      { name: 'Ceviz İçi', price: 449, unit: 'kg', emoji: '🌰' },
      { name: 'Osmaniye Yer Fıstığı', price: 239, unit: 'kg', emoji: '🥜', badge: 'Yöresel', featured: true, description: 'Osmaniye\'nin meşhur yer fıstığı, kavrulmuş.' },
    ],
  },
]

async function run() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[seed] ${m}`)

  const ensureUser = async (collection: 'users' | 'couriers' | 'customers', email: string, data: Record<string, unknown>) => {
    const found = await payload.find({ collection, where: { email: { equals: email } }, limit: 1 })
    if (found.docs[0]) return found.docs[0]
    log(`kullanıcı: ${email}`)
    return payload.create({ collection, data: { email, ...data } as never })
  }

  await ensureUser('users', 'admin@koskmanav.com', { password: 'Kosk1234!', name: 'Köşk Manav Yönetici' })
  await ensureUser('couriers', 'kurye@koskmanav.com', {
    password: 'Kurye1234!',
    name: 'Mehmet Kurye',
    phone: '05001112233',
    vehicle: 'motor',
    plate: '80 KM 001',
    isOnline: true,
    lastLocation: { lat: 37.0705, lng: 36.2405, updatedAt: new Date().toISOString() },
  })
  await ensureUser('couriers', 'kurye2@koskmanav.com', { password: 'Kurye1234!', name: 'Ali Araç', phone: '05004445566', vehicle: 'car', plate: '80 KM 002' })
  await ensureUser('customers', 'musteri@koskmanav.com', {
    password: 'Musteri1234!',
    name: 'Ayşe Yılmaz',
    phone: '05321234567',
    discountPercent: 5,
    addresses: [{ title: 'Ev', neighborhood: 'Fakıuşağı', address: 'Atatürk Cad. No:12 Daire:3', directions: 'Eczanenin üstü' }],
  })

  let sort = 0
  for (const cat of CATEGORIES) {
    const slug = slugify(cat.name)
    let category = (await payload.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1 })).docs[0]
    if (!category) {
      category = await payload.create({ collection: 'categories', data: { name: cat.name, emoji: cat.emoji, color: cat.color, sortOrder: sort++ } })
      log(`kategori: ${cat.name}`)
    }
    let pSort = 0
    for (const p of cat.products) {
      const pslug = slugify(p.name)
      const exists = await payload.count({ collection: 'products', where: { slug: { equals: pslug } } })
      if (exists.totalDocs) continue
      await payload.create({
        collection: 'products',
        data: {
          name: p.name,
          category: category.id,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          unit: p.unit,
          emoji: p.emoji,
          weightPerUnitKg: p.weightPerUnitKg ?? (p.unit === 'kg' ? 1 : 0.5),
          isSeasonal: Boolean(p.seasonMonths),
          seasonMonths: p.seasonMonths?.map(String) as never,
          isFeatured: Boolean(p.featured),
          badge: p.badge,
          description: p.description ?? `Günlük taze ${p.name.toLocaleLowerCase('tr-TR')}. Köşk Manav güvencesiyle Osmaniye Merkez'e kapına kadar.`,
          bulkTiers: p.bulk?.map(([minQty, unitPrice]) => ({ minQty, unitPrice })),
          sortOrder: pSort++,
          active: true,
          inStock: true,
        },
      })
    }
  }
  log('ürünler tamam')

  const banners = [
    { title: 'Bahçeden kapına, 40 dakikada', subtitle: 'Osmaniye Merkez\'e motor kurye ile taze meyve-sebze. Kapıda nakit veya kartla öde.', emoji: '🛵', bgColor: '#1f7f39', textColor: '#ffffff', link: '/urunler', ctaLabel: 'Alışverişe Başla', placement: 'hero' },
    { title: 'Mevsim meyveleri geldi!', subtitle: 'Nar, mandalina, ayva ve Trabzon hurması tezgâhta. Haftanın fırsatlarını kaçırma.', emoji: '🍊', bgColor: '#2f9e44', textColor: '#ffffff', link: '/mevsim-meyveleri', ctaLabel: 'Mevsimdekiler', placement: 'hero' },
    { title: 'Esnafa toplu alım fiyatları', subtitle: 'Restoran, kafe ve oteller için kasa/çuval fiyatları. Büyük siparişler araçla gelir.', emoji: '🚚', bgColor: '#8fd14f', textColor: '#1f7f39', link: '/toplu-siparis', ctaLabel: 'Teklif Al', placement: 'hero' },
    { title: 'İlk siparişe %10 indirim', subtitle: 'Sepette HOSGELDIN kodunu kullan.', emoji: '🎁', bgColor: '#fff4e6', textColor: '#1f7f39', link: '/urunler', ctaLabel: 'Hemen Kullan', placement: 'home_middle' },
    { title: '1500₺ üzeri sepette %5, 3000₺ üzeri %10', subtitle: 'İndirim sepette otomatik uygulanır.', emoji: '💚', bgColor: '#edfaf0', textColor: '#1f7f39', link: '/kampanyalar', ctaLabel: 'Kampanyalar', placement: 'home_middle' },
  ]
  // Bannerlar sadece hiç yoksa oluşturulur (başlıkları panelden/seed:images ile değişebildiği için başlığa göre kontrol edilmez)
  const bannerCount = await payload.count({ collection: 'banners' })
  if (!bannerCount.totalDocs) {
    for (const [i, b] of banners.entries()) {
      await payload.create({ collection: 'banners', data: { ...b, sortOrder: i, active: true } as never })
    }
  }

  const coupons = [
    { code: 'HOSGELDIN', description: 'İlk siparişe %10', type: 'percent', value: 10, minCartTotal: 250, firstOrderOnly: true },
    { code: 'KOSK50', description: '600₺ üzeri 50₺ indirim', type: 'fixed', value: 50, minCartTotal: 600 },
  ]
  for (const c of coupons) {
    const exists = await payload.count({ collection: 'coupons', where: { code: { equals: c.code } } })
    if (!exists.totalDocs) await payload.create({ collection: 'coupons', data: { ...c, active: true } as never })
  }

  const pages = [
    {
      title: 'Sıkça Sorulan Sorular',
      slug: 'sss',
      faq: [
        { question: 'Nerelere teslimat yapıyorsunuz?', answer: 'Şu an Osmaniye Merkez ilçesindeki mahallelere teslimat yapıyoruz. Sipariş ekranında mahalle listesini görebilirsiniz.' },
        { question: 'Ödemeyi nasıl yapabilirim?', answer: 'Kapıda nakit veya kapıda kredi/banka kartı ile ödeyebilirsiniz. Kurye POS cihazı getirir.' },
        { question: 'Siparişim ne kadar sürede gelir?', answer: 'Ortalama 30-45 dakika. Büyük/toplu siparişler araçla, gün içinde planlanan saatte teslim edilir.' },
        { question: 'Kuryeyi nasıl takip ederim?', answer: 'Sipariş sonrası verilen takip kodu ile "Sipariş Takip" sayfasından kuryenin konumunu harita üzerinde canlı izleyebilirsiniz.' },
        { question: 'Ürün beğenmezsem?', answer: 'Kapıda kontrol edin; beğenmediğiniz ürünü kuryeye iade edebilirsiniz, ücreti tutardan düşülür.' },
        { question: 'Minimum sipariş tutarı var mı?', answer: 'Evet, minimum sipariş tutarı 250₺. 750₺ üzeri motor kurye teslimatı ücretsizdir.' },
      ],
    },
    { title: 'Mesafeli Satış Sözleşmesi', slug: 'mesafeli-satis-sozlesmesi', summary: 'Bu metin şablondur; yayın öncesi hukuk danışmanınıza kontrol ettirin.' },
    { title: 'Gizlilik ve KVKK Aydınlatma Metni', slug: 'gizlilik', summary: 'Bu metin şablondur; yayın öncesi hukuk danışmanınıza kontrol ettirin.' },
    { title: 'İptal ve İade Politikası', slug: 'iade', summary: 'Taze ürünlerde kapıda kontrol ve iade hakkınız vardır. Teslimden sonra sorun yaşarsanız 24 saat içinde bize ulaşın.' },
  ]
  for (const pg of pages) {
    const exists = await payload.count({ collection: 'pages', where: { slug: { equals: pg.slug } } })
    if (!exists.totalDocs) await payload.create({ collection: 'pages', data: pg as never })
  }

  const settings = await payload.findGlobal({ slug: 'site-settings' })
  if (!settings.storeName) await payload.updateGlobal({ slug: 'site-settings', data: {} })

  log('tamamlandı ✅')
  process.exit(0)
}

try {
  await run()
} catch (err) {
  console.error(err)
  process.exit(1)
}
