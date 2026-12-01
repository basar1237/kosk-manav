import { Box, Group, Text, Title } from '@mantine/core'
import { IconBolt, IconCash, IconClipboardCheck, IconLeaf, IconMapPin, IconMotorbike, IconShoppingCart, IconTruck } from '@tabler/icons-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { FrequentlyBought } from '@/components/shop/FrequentlyBought'
import { BannerSlide, HeroCarousel } from '@/components/shop/HeroCarousel'
import { SectionHeader } from '@/components/shop/ProductGrid'
import { ProductRail } from '@/components/shop/ProductRail'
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
    getSeasonalProducts(14),
    getProducts({ where: { isFeatured: { equals: true } }, limit: 14 }),
    getDiscountedProducts(14),
    getProducts({ where: { unit: { equals: 'kasa' } }, limit: 1 }),
  ])
  const bulkImage = mediaUrl(bulkCat[0]?.images?.[0], 'card') ?? mediaUrl(categories.find((c) => c.slug === 'toplu-alim-kasa')?.image, 'card')
  const eta = settings.avgDeliveryMinutes ?? 40
  const freeAbove = settings.freeDeliveryThreshold ?? 750
  const carKg = settings.carWeightThresholdKg ?? 25

  const perks = [
    { icon: IconBolt, t: `${Math.max(eta - 10, 15)}–${eta} dakikada`, d: 'Osmaniye Merkez’e', c: '#2fb552' },
    { icon: IconMotorbike, t: `${formatTL(freeAbove)} üzeri`, d: 'Teslimat ücretsiz', c: '#ff6200' },
    { icon: IconCash, t: 'Kapıda ödeme', d: 'Nakit veya kart', c: '#1c7ed6' },
    { icon: IconLeaf, t: 'Her sabah taze', d: 'Halden, bahçeden', c: '#e0a800' },
  ]

  const steps = [
    { icon: IconShoppingCart, t: 'Sepetini doldur', d: 'Gramajı sen seç; kg, adet ya da kasa.' },
    { icon: IconClipboardCheck, t: 'Siparişi onayla', d: 'Hemen ya da istediğin saat aralığına.' },
    { icon: IconMapPin, t: 'Kuryeni canlı izle', d: 'Siparişin hazırlanır, kurye haritada görünür.' },
    { icon: IconCash, t: 'Kapıda öde', d: 'Ürünleri kontrol et, nakit veya kartla öde.' },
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

      {/* Üst vitrin: solda slayt, sağda iki kampanya kutusu (mobilde yana kayar) */}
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
          <div key={p.t} className="km-perk" style={{ ['--c' as string]: p.c }}>
            <span className="km-perk-icon">
              <p.icon size={22} stroke={2} />
            </span>
            <span>
              <b>{p.t}</b>
              <small>{p.d}</small>
            </span>
          </div>
        ))}
      </div>

      <section className="km-section">
        <SectionHeader title="Kategoriler" href="/urunler" cta="Tüm ürünler" />
        <div className="km-cat-grid">
          {categories.map((c) => {
            const img = mediaUrl(c.image, 'card')
            return (
              <Link key={c.id} href={`/kategori/${c.slug}`} className="km-cat-tile">
                <span className="km-cat-tile-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {img ? <img src={img} alt="" loading="lazy" /> : c.emoji}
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
          <SectionHeader title="Mevsimin tazeleri 🍊" subtitle="Tam mevsiminde, en lezzetli ve en uygun hâlleriyle" href="/mevsim-meyveleri" />
          <ProductRail products={seasonal.map(toCard)} priority />
        </section>
      )}

      {featured.length > 0 && (
        <section className="km-section" style={{ paddingTop: 4 }}>
          <SectionHeader title="Çok satanlar 🔥" subtitle="Osmaniye’nin sepetinden eksik olmayanlar" href="/urunler" />
          <ProductRail products={featured.map(toCard)} />
        </section>
      )}

      {discounted.length > 0 && (
        <section className="km-section" style={{ paddingTop: 4 }}>
          <SectionHeader title="İndirimdekiler 🏷️" subtitle="Bu hafta tezgâhta fiyatı düşenler" href="/kampanyalar" />
          <ProductRail products={discounted.map(toCard)} />
        </section>
      )}

      {/* Toplu alım şeridi */}
      <Box
        my="md"
        className="km-bulk"
        style={{
          backgroundImage: bulkImage
            ? `linear-gradient(90deg, rgba(23,97,44,.97) 0%, rgba(31,127,57,.9) 45%, rgba(47,181,82,0) 82%), url(${bulkImage})`
            : undefined,
        }}
      >
        <Group p={{ base: 22, sm: 40 }} mih={{ base: 180, sm: 220 }} align="center">
          <div style={{ maxWidth: 480 }}>
            <span className="km-hero-pill">
              <IconTruck size={14} /> Esnafa ve kalabalık sofralara
            </span>
            <Title order={2} c="white" fz={{ base: 24, sm: 34 }} mt={10} lh={1.1}>
              Kasa kasa al, araçla gelsin
            </Title>
            <Text c="rgba(255,255,255,.88)" mt={6} fw={600} fz={{ base: 'sm', sm: 'md' }}>
              Toplu fiyat · {carKg} kg ve üzeri siparişler araçla teslim
            </Text>
            <Group mt="lg" gap="sm">
              <LinkButton href="/kategori/toplu-alim-kasa" size="md" variant="white" color="forest">
                Kasa ürünleri
              </LinkButton>
              <LinkButton href="/toplu-siparis" size="md" variant="outline" color="white" style={{ borderColor: 'rgba(255,255,255,.7)', color: '#fff' }}>
                Teklif al
              </LinkButton>
            </Group>
          </div>
        </Group>
      </Box>

      <section className="km-section">
        <SectionHeader title="Köşk Manav nasıl çalışır?" subtitle="Dört adımda manav kapında" />
        <div className="km-steps">
          {steps.map((s) => (
            <div key={s.t} className="km-step">
              <div className="km-step-icon">
                <s.icon size={24} stroke={1.9} />
              </div>
              <b>{s.t}</b>
              <span>{s.d}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Kampanya şeridi */}
      <div className="km-deals" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="km-deal" style={{ ['--c' as string]: '#1f7f39' }}>
          <span>🛵</span>
          <div>
            <b>{formatTL(freeAbove)} üzeri</b> teslimat ücretsiz
          </div>
        </div>
        {(settings.cartTierDiscounts ?? []).map((t, i) => (
          <div key={t.id ?? t.minTotal} className="km-deal" style={{ ['--c' as string]: i % 2 ? '#c27c00' : '#e35400' }}>
            <span>🎁</span>
            <div>
              <b>{formatTL(t.minTotal)} üzeri</b> sepette %{t.percent} indirim
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
