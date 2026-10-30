import { Badge, Group, Paper, SimpleGrid, Text } from '@mantine/core'
import type { Metadata } from 'next'

import { pageMetadata } from '@/components/seo/site'
import { ProductBrowser } from '@/components/shop/ProductBrowser'
import { PageHeader } from '@/components/ui/PageHeader'
import { getProducts, toCard } from '@/lib/data'
import { MONTHS } from '@/shared/constants'
import { isInSeason } from '@/shared/pricing'

export const metadata: Metadata = {
  ...pageMetadata({ path: '/mevsim-meyveleri' }),
  title: 'Mevsim Meyveleri',
  description: 'Kavun, karpuz, nar, mandalina… Mevsimi gelen meyveler tam lezzetinde Köşk Manav’da.',
}

export default async function SeasonalPage() {
  const all = await getProducts({ where: { isSeasonal: { equals: true } }, limit: 300 })
  const now = all.filter((p) => isInSeason(p.seasonMonths))
  const later = all.filter((p) => !isInSeason(p.seasonMonths))
  const month = MONTHS[new Date().getMonth()]

  return (
    <>
      <PageHeader image="mevsim" title={`🍉 ${month} Ayının Mevsim Ürünleri`} subtitle="Mevsiminde yenen meyve hem daha lezzetli hem daha uygun. Kavun-karpuz yazın, narenciye kışın tezgâhta." crumbs={[{ label: 'Mevsim Meyveleri' }]} />
      <div className="km-container km-section">
        <ProductBrowser products={now.map(toCard)} />

        {later.length > 0 && (
          <>
            <Text fw={800} fz="xl" c="forest.8" mt={48} mb="sm">
              📅 Mevsim takvimi
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="sm">
              {later.map((p) => (
                <Paper key={p.id} p="sm" withBorder>
                  <Group justify="space-between" wrap="nowrap">
                    <Text fw={700}>
                      {p.emoji} {p.name}
                    </Text>
                    <Group gap={4} justify="flex-end">
                      {(p.seasonMonths ?? []).map((m) => (
                        <Badge key={m} size="xs" variant="light" color="lime" c="forest.8">
                          {MONTHS[Number(m) - 1].slice(0, 3)}
                        </Badge>
                      ))}
                    </Group>
                  </Group>
                </Paper>
              ))}
            </SimpleGrid>
            <Text c="dimmed" fz="sm" mt="xs">
              Mevsimi geldiğinde bu ürünler otomatik olarak satışa açılır.
            </Text>
          </>
        )}
      </div>
    </>
  )
}
