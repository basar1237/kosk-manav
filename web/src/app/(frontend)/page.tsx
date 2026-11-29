import { Box, Group, SimpleGrid, Text, Title } from '@mantine/core'
import { IconBolt, IconCash, IconLeaf, IconTruck } from '@tabler/icons-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { FrequentlyBought } from '@/components/shop/FrequentlyBought'
import { BannerSlide, HeroCarousel } from '@/components/shop/HeroCarousel'
import { ProductGrid, SectionHeader } from '@/components/shop/ProductGrid'
import { JsonLd } from '@/components/seo/JsonLd'
import { pageMetadata, websiteJsonLd } from '@/components/seo/site'
import { LinkButton } from '@/components/ui/links'
import {
  getBanners,
  getCategories,
  getDiscountedProducts,
  getProducts,
  getSeasonalProducts,
  getSiteSettings,
  mediaUrl,
  toBanner,
  toCard,
} from '@/lib/data'
import { formatTL } from '@/shared/pricing'

export const revalidate = 60

export const metadata: Metadata = pageMetadata({ path: '/' })

export default async function HomePage() {
  const [settings, categories, hero, middle, seasonal, featured, discounted, bulkCat] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getBanners('hero'),
    getBanners('home_middle'),
    getSeasonalProducts(12),
    getProducts({ where: { isFeatured: { equals: true } }, limit: 12 }),
    getDiscountedProducts(12),
    getProducts({ where: { unit: { equals: 'kasa' } }, limit: 1 }),
  ])
  const bulkImage = mediaUrl(bulkCat[0]?.images?.[0], 'card') ?? mediaUrl(categories.find((c) => c.slug === 'toplu-alim-kasa')?.image, 'card')
  const eta = settings.avgDeliveryMinutes ?? 40

  const perks = [
    { icon: IconBolt, t: `${Math.max(eta - 10, 15)}–${eta} dk teslimat` },
    { icon: IconCash, t: 'Kapıda nakit / kart' },
    { icon: IconLeaf, t: 'Her sabah taze' },
    { icon: IconTruck, t: 'Toplu siparişe araç' },
  ]

  return (
    <div className="km-container">
      {/* Sayfanın tek H1'i: arama motorları ana sayfanın konusunu buradan okur (görsel olarak gizli) */}
      <h1
        style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}
      >
        Osmaniye online manav: taze meyve ve sebze kurye ile kapınızda
      </h1>
      <JsonLd data={websiteJsonLd()} />
      {/* Üst vitrin: solda büyük slayt, sağda iki kampanya kutusu (Trendyol/Getir düzeni) */}
      <div className="km-hero-grid">
        <HeroCarousel banners={hero.map(toBanner)} />
        {middle.length > 0 && (
          <div className="km-hero-side">
            {middle.slice(0, 2).map((b) => (
              <BannerSlide key={b.id} b={toBanner(b)} compact />
            ))}
          </div>
        )}
      </div>

      <div className="km-perks" style={{ marginTop: 14 }}>
        {perks.map((p) => (
          <div key={p.t} className="km-perk">
            <p.icon size={16} /> {p.t}
          </div>
        ))}
      </div>

      {/* Kategoriler — fotoğraflı kutular */}
      <section className="km-section">
        <SectionHeader title="Kategoriler" href="/urunler" cta="Tüm ürünler" />
        <div className="km-cat-grid">
          {categories.map((c) => {
            const img = mediaUrl(c.image, 'card')
            return (
              <Link key={c.id} href={`/kategori/${c.slug}`} className="km-cat-tile">
                <span className="km-cat-tile-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {img ? <img src={img} alt={c.name} loading="lazy" /> : c.emoji}
                </span>
                <span className="km-cat-tile-name">{c.name}</span>
              </Link>
            )
          })}
          <Link href="/kampanyalar" className="km-cat-tile">
            <span className="km-cat-tile-img km-cat-tile-promo">%</span>
            <span className="km-cat-tile-name">Kampanyalar</span>
          </Link>
        </div>
      </section>

      <FrequentlyBought />

      {seasonal.length > 0 && (
        <section className="km-section" style={{ paddingTop: 4 }}>
          <SectionHeader title="Mevsimin Tazeleri 🍊" href="/mevsim-meyveleri" />
          <ProductGrid products={seasonal.map(toCard)} />
        </section>
      )}

      <section className="km-section">
        <SectionHeader title="Çok Satanlar 🔥" href="/urunler" />
        <ProductGrid products={featured.map(toCard)} />
      </section>

      {/* Toplu alım — canlı şerit */}
      <Box
        my="lg"
        className="km-bulk"
        style={{
          backgroundImage: bulkImage
            ? `linear-gradient(90deg, rgba(23,97,44,.96) 0%, rgba(38,154,69,.88) 42%, rgba(47,181,82,0) 78%), url(${bulkImage})`
            : undefined,
        }}
      >
        <Group p={{ base: 24, sm: 40 }} mih={200} align="center">
          <div style={{ maxWidth: 480 }}>
            <span className="km-hero-pill">🚚 Esnafa özel</span>
            <Title order={2} c="white" fz={{ base: 26, sm: 34 }} mt={10} lh={1.1}>
              Kasa kasa al, araçla gelsin
            </Title>
            <Text c="rgba(255,255,255,.9)" mt={6} fw={600}>
              Toplu fiyat • {settings.carWeightThresholdKg ?? 25} kg ve üzeri araçla teslim
            </Text>
            <Group mt="lg" gap="sm">
              <LinkButton href="/kategori/toplu-alim-kasa" size="md" variant="white" color="forest">
                Kasa Ürünleri
              </LinkButton>
              <LinkButton href="/toplu-siparis" size="md" color="tomato">
                Teklif Al
              </LinkButton>
            </Group>
          </div>
        </Group>
      </Box>

      {discounted.length > 0 && (
        <section className="km-section">
          <SectionHeader title="İndirimde 🏷️" href="/kampanyalar" />
          <ProductGrid products={discounted.map(toCard)} />
        </section>
      )}

      {/* Kampanya şeridi */}
      <SimpleGrid cols={{ base: 1, sm: 1 + (settings.cartTierDiscounts?.length ?? 0) }} spacing="sm" my="lg">
        <div className="km-deal" style={{ ['--c' as string]: '#2fb552' }}>
          <span>🛵</span>
          <b>{formatTL(settings.freeDeliveryThreshold ?? 750)} üzeri</b> ücretsiz teslimat
        </div>
        {(settings.cartTierDiscounts ?? []).map((t, i) => (
          <div key={t.id ?? t.minTotal} className="km-deal" style={{ ['--c' as string]: i % 2 ? '#e0a800' : '#ff6200' }}>
            <span>🎁</span>
            <b>{formatTL(t.minTotal)} üzeri</b> %{t.percent} indirim
          </div>
        ))}
      </SimpleGrid>
    </div>
  )
}
