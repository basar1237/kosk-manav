import { Box, Group, SimpleGrid, Text, Title } from '@mantine/core'
import { IconBolt, IconCash, IconLeaf, IconTruck } from '@tabler/icons-react'
import Link from 'next/link'

import { BannerSlide, HeroCarousel } from '@/components/shop/HeroCarousel'
import { ProductGrid, SectionHeader } from '@/components/shop/ProductGrid'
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

export default async function HomePage() {
  const [settings, categories, hero, middle, seasonal, featured, discounted, bulkCat] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getBanners('hero'),
    getBanners('home_middle'),
    getSeasonalProducts(10),
    getProducts({ where: { isFeatured: { equals: true } }, limit: 10 }),
    getDiscountedProducts(10),
    getProducts({ where: { unit: { equals: 'kasa' } }, limit: 1 }),
  ])
  const bulkImage = mediaUrl(bulkCat[0]?.images?.[0], 'card') ?? mediaUrl(categories.find((c) => c.slug === 'toplu-alim-kasa')?.image, 'card')

  const perks = [
    { icon: IconBolt, t: '~40 dk teslimat' },
    { icon: IconCash, t: 'Kapıda nakit / kart' },
    { icon: IconLeaf, t: 'Her sabah taze' },
    { icon: IconTruck, t: 'Toplu siparişe araç' },
  ]

  return (
    <div className="km-container">
      <Box pt={{ base: 'sm', sm: 'lg' }}>
        <HeroCarousel banners={hero.map(toBanner)} />
      </Box>

      <div className="km-perks" style={{ marginTop: 14 }}>
        {perks.map((p) => (
          <div key={p.t} className="km-perk">
            <p.icon size={18} /> {p.t}
          </div>
        ))}
      </div>

      {/* Kategoriler — yuvarlak fotoğraflar */}
      <section className="km-section">
        <div className="km-chip-scroll" style={{ gap: 18, justifyContent: 'space-between', paddingBottom: 4 }}>
          {categories.map((c) => {
            const img = mediaUrl(c.image, 'thumbnail')
            return (
              <Link key={c.id} href={`/kategori/${c.slug}`} className="km-cat">
                <span className="km-cat-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {img ? <img src={img} alt={c.name} /> : c.emoji}
                </span>
                <Text fw={700} fz={{ base: 13, sm: 14 }} c="forest.8" lh={1.2} maw={120}>
                  {c.name}
                </Text>
              </Link>
            )
          })}
        </div>
      </section>

      {seasonal.length > 0 && (
        <section className="km-section" style={{ paddingTop: 4 }}>
          <SectionHeader title="Mevsimin Tazeleri" href="/mevsim-meyveleri" />
          <ProductGrid products={seasonal.map(toCard)} />
        </section>
      )}

      <section className="km-section">
        <SectionHeader title="Çok Satanlar" href="/urunler" />
        <ProductGrid products={featured.map(toCard)} />
      </section>

      {middle.length > 0 && (
        <SimpleGrid cols={{ base: 1, md: Math.min(middle.length, 2) }} spacing="md" my="sm">
          {middle.slice(0, 2).map((b) => (
            <BannerSlide key={b.id} b={toBanner(b)} compact />
          ))}
        </SimpleGrid>
      )}

      {discounted.length > 0 && (
        <section className="km-section">
          <SectionHeader title="İndirimde" href="/kampanyalar" />
          <ProductGrid products={discounted.map(toCard)} />
        </section>
      )}

      {/* Toplu alım — tek satır + fotoğraf */}
      <Box
        my="xl"
        style={{
          borderRadius: 28,
          overflow: 'hidden',
          background: bulkImage
            ? `linear-gradient(90deg, rgba(238,248,241,.97) 0%, rgba(238,248,241,.92) 45%, rgba(238,248,241,0) 75%), url(${bulkImage}) right center/cover`
            : '#eef8f1',
        }}
      >
        <Group p={{ base: 24, sm: 44 }} mih={220} align="center">
          <div style={{ maxWidth: 460 }}>
            <Title order={2} c="forest.8" fz={{ base: 24, sm: 32 }}>
              Kasa kasa al, araçla gelsin
            </Title>
            <Text c="dimmed" mt={6}>
              Esnafa toplu fiyat • {settings.carWeightThresholdKg ?? 25} kg ve üzeri araçla teslim
            </Text>
            <Group mt="lg">
              <LinkButton href="/kategori/toplu-alim-kasa" size="md">
                Kasa Ürünleri
              </LinkButton>
              <LinkButton href="/toplu-siparis" size="md" variant="white" color="forest">
                Teklif Al
              </LinkButton>
            </Group>
          </div>
        </Group>
      </Box>

      {/* Kampanya şeridi */}
      <SimpleGrid cols={{ base: 1, sm: 1 + (settings.cartTierDiscounts?.length ?? 0) }} spacing="sm" mb="md">
        <Box p="md" style={{ borderRadius: 18, background: '#f4fbe9', textAlign: 'center' }}>
          <Text fw={800} c="forest.8">
            🛵 {formatTL(settings.freeDeliveryThreshold ?? 750)} üzeri ücretsiz teslimat
          </Text>
        </Box>
        {(settings.cartTierDiscounts ?? []).map((t) => (
          <Box key={t.id ?? t.minTotal} p="md" style={{ borderRadius: 18, background: '#eef8f1', textAlign: 'center' }}>
            <Text fw={800} c="forest.8">
              🎁 {formatTL(t.minTotal)} üzeri %{t.percent} indirim
            </Text>
          </Box>
        ))}
      </SimpleGrid>
    </div>
  )
}
