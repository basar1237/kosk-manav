import { Alert, Paper, SimpleGrid, Text, Title } from '@mantine/core'
import type { Metadata } from 'next'

import { pageMetadata } from '@/components/seo/site'
import { ProductGrid, SectionHeader } from '@/components/shop/ProductGrid'
import { PageHeader } from '@/components/ui/PageHeader'
import { getDiscountedProducts, getPayloadClient, getSiteSettings, toCard } from '@/lib/data'
import { formatTL } from '@/shared/pricing'

export const metadata: Metadata = { ...pageMetadata({ path: '/kampanyalar' }), title: 'Kampanyalar', description: 'Sepet indirimleri, kupon kodları, ücretsiz teslimat ve haftanın indirimli ürünleri.' }

export default async function CampaignsPage() {
  const payload = await getPayloadClient()
  const [settings, discounted, coupons] = await Promise.all([
    getSiteSettings(),
    getDiscountedProducts(40),
    // Kupon listesi API'de gizli; burada sadece aktif ve herkese açık olanların kodunu gösteriyoruz
    payload.find({ collection: 'coupons', where: { active: { equals: true } }, limit: 20, overrideAccess: true }),
  ])
  const now = new Date()
  const visibleCoupons = coupons.docs.filter((c) => !c.validUntil || new Date(c.validUntil) > now)

  return (
    <>
      <PageHeader image="kampanya" title="🏷️ Kampanyalar" subtitle="Kampanyalar birleşmez; sepetine en avantajlı olan otomatik uygulanır." crumbs={[{ label: 'Kampanyalar' }]} />
      <div className="km-container km-section">
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
          <Paper p="lg" withBorder>
            <Text fz={36}>🛵</Text>
            <Title order={3} c="forest.8">
              {formatTL(settings.freeDeliveryThreshold ?? 750)} üzeri ücretsiz teslimat
            </Title>
            <Text c="dimmed" fz="sm">
              Motor kurye siparişlerinde. Altında teslimat {formatTL(settings.motorDeliveryFee ?? 39.9)}.
            </Text>
          </Paper>
          <Paper p="lg" withBorder>
            <Text fz={36}>🚚</Text>
            <Title order={3} c="forest.8">
              Araçla teslimat {formatTL(settings.carFreeDeliveryThreshold ?? 2500)} üzeri ücretsiz
            </Title>
            <Text c="dimmed" fz="sm">
              {settings.carWeightThresholdKg ?? 25} kg ve üzeri toplu siparişler araçla gelir.
            </Text>
          </Paper>
          {(settings.cartTierDiscounts ?? []).map((t) => (
            <Paper key={t.id ?? t.minTotal} p="lg" withBorder style={{ borderColor: '#8fd14f' }}>
              <Text fz={36}>🎁</Text>
              <Title order={3} c="forest.8">
                {formatTL(t.minTotal)} üzeri sepette %{t.percent}
              </Title>
              <Text c="dimmed" fz="sm">
                Kod gerekmez, sepette otomatik.
              </Text>
            </Paper>
          ))}
          {visibleCoupons.map((c) => (
            <Paper key={c.id} p="lg" style={{ background: '#1f7f39', color: '#fff' }}>
              <Text fz={36}>🎟️</Text>
              <Title order={3} c="lime.4" ff="monospace">
                {c.code}
              </Title>
              <Text fz="sm" c="rgba(255,255,255,.85)">
                {c.description ?? (c.type === 'percent' ? `%${c.value} indirim` : `${formatTL(c.value)} indirim`)}
                {c.minCartTotal ? ` • en az ${formatTL(c.minCartTotal)}` : ''}
                {c.firstOrderOnly ? ' • ilk siparişe özel' : ''}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>
        <Alert color="lime" mt="lg" variant="light" title="Nasıl uygulanır?">
          Kupon kodunu sepet sayfasında gir. Kupon, sepet kademesi ve size özel indirim arasından en yüksek olanı geçerli olur.
        </Alert>

        <section className="km-section">
          <SectionHeader title="İndirimdeki ürünler" />
          <ProductGrid products={discounted.map(toCard)} />
        </section>
      </div>
    </>
  )
}
