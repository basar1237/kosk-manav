import { Grid, GridCol, Group, Paper, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconBox, IconBuildingStore, IconCalendarRepeat, IconTruck } from '@tabler/icons-react'
import type { Metadata } from 'next'

import { BulkOrderForm } from '@/components/forms/BulkOrderForm'
import { pageMetadata } from '@/components/seo/site'
import { LinkButton } from '@/components/ui/links'
import { PageHeader } from '@/components/ui/PageHeader'
import { getSiteSettings } from '@/lib/data'
import { DEFAULT_PRICING, formatTL } from '@/shared/pricing'

export const revalidate = 300

export const metadata: Metadata = {
  ...pageMetadata({ path: '/toplu-siparis' }),
  title: 'Toplu / Esnaf Siparişi',
  description:
    'Restoran, kafe, otel, düğün ve kışlık alımlar için Köşk Manav’dan kasa-çuval fiyatıyla toplu meyve sebze teklifi alın. Büyük siparişler araçla teslim.',
}

export default async function BulkOrderPage() {
  const s = await getSiteSettings()
  const carKg = s.carWeightThresholdKg ?? DEFAULT_PRICING.carWeightThresholdKg
  const carFree = s.carFreeDeliveryThreshold ?? DEFAULT_PRICING.carFreeDeliveryThreshold

  const perks = [
    { icon: IconBox, title: 'Kasa-çuval fiyatı', text: 'Miktar arttıkça birim fiyat düşer. Kasa ve çuval alımda tezgâh fiyatından çok daha uygun.' },
    { icon: IconTruck, title: 'Araçla teslimat', text: `${carKg} kg üzeri siparişler araçla gelir; ${formatTL(carFree)} üzeri araç teslimatı ücretsiz.` },
    { icon: IconCalendarRepeat, title: 'Düzenli tedarik', text: 'Haftalık veya günlük düzenli sipariş verin; ürünleriniz her sabah hazır olsun.' },
    { icon: IconBuildingStore, title: 'Esnafa özel', text: 'Restoran, kafe, otel, okul yemekhanesi, düğün-mevlit ve kışlık alımlar.' },
  ]

  return (
    <>
      <PageHeader image="toplu"
        title="Toplu / Esnaf Siparişi"
        subtitle="İşletmeniz ya da kalabalık sofranız için kasa-çuval fiyatıyla teklif alın."
        crumbs={[{ label: 'Toplu Sipariş' }]}
      />
      <div className="km-container">
        <section className="km-section">
          <Grid gutter={{ base: 'md', md: 'xl' }}>
            <GridCol span={{ base: 12, md: 7 }} order={{ base: 2, md: 1 }}>
              <BulkOrderForm />
            </GridCol>
            <GridCol span={{ base: 12, md: 5 }} order={{ base: 1, md: 2 }}>
              <Stack gap="sm">
                {perks.map((p) => (
                  <Paper key={p.title} p="md" withBorder style={{ borderColor: 'var(--km-border)' }}>
                    <Group wrap="nowrap" align="flex-start">
                      <ThemeIcon size={46} radius="md" color="lime" variant="light">
                        <p.icon size={24} color="#269a45" />
                      </ThemeIcon>
                      <div>
                        <Text fw={800} c="forest.8">
                          {p.title}
                        </Text>
                        <Text fz="sm" c="dimmed">
                          {p.text}
                        </Text>
                      </div>
                    </Group>
                  </Paper>
                ))}
                <Paper p="lg" bg="forest.8" style={{ backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(143,209,79,.3), transparent 50%)' }}>
                  <Title order={3} fz="lg" c="white">
                    Hemen sipariş vermek mi istiyorsunuz?
                  </Title>
                  <Text fz="sm" c="rgba(255,255,255,.8)" mt={4} mb="md">
                    Kasa ürünlerimizi doğrudan sepete ekleyebilirsiniz; toplu fiyat otomatik uygulanır.
                  </Text>
                  <LinkButton href="/kategori/toplu-alim-kasa" color="lime" c="forest.9">
                    Kasa ürünlerini gör
                  </LinkButton>
                </Paper>
              </Stack>
            </GridCol>
          </Grid>
        </section>
      </div>
    </>
  )
}
