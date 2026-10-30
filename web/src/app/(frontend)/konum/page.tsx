import { Badge, Button, Grid, GridCol, Group, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconCar, IconClock, IconDirections, IconMapPin, IconMotorbike, IconShoppingBag } from '@tabler/icons-react'
import type { Metadata } from 'next'

import { MapView } from '@/components/map/Map'
import { pageMetadata } from '@/components/seo/site'
import { LinkAnchor } from '@/components/ui/links'
import { PageHeader } from '@/components/ui/PageHeader'
import { getSiteSettings } from '@/lib/data'
import { DEFAULT_NEIGHBORHOODS, DEFAULT_STORE_LOCATION } from '@/shared/constants'
import { DEFAULT_PRICING, formatTL } from '@/shared/pricing'

export const revalidate = 300

export const metadata: Metadata = {
  ...pageMetadata({ path: '/konum' }),
  title: 'Konum & Teslimat Bölgesi',
  description: 'Köşk Manav mağaza konumu, yol tarifi ve Osmaniye Merkez’de teslimat yaptığımız mahalleler, minimum sipariş ve teslimat ücretleri.',
}

export default async function LocationPage() {
  const s = await getSiteSettings()
  const lat = s.storeLat ?? DEFAULT_STORE_LOCATION.lat
  const lng = s.storeLng ?? DEFAULT_STORE_LOCATION.lng
  const neighborhoods = s.neighborhoods?.length ? s.neighborhoods.map((n) => n.name) : DEFAULT_NEIGHBORHOODS
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`

  const minOrder = s.minOrderAmount ?? DEFAULT_PRICING.minOrderAmount
  const motorFee = s.motorDeliveryFee ?? DEFAULT_PRICING.motorDeliveryFee
  const motorFree = s.freeDeliveryThreshold ?? DEFAULT_PRICING.freeDeliveryThreshold
  const carKg = s.carWeightThresholdKg ?? DEFAULT_PRICING.carWeightThresholdKg
  const carFee = s.carDeliveryFee ?? DEFAULT_PRICING.carDeliveryFee
  const carFree = s.carFreeDeliveryThreshold ?? DEFAULT_PRICING.carFreeDeliveryThreshold

  const rules = [
    { icon: IconShoppingBag, color: 'lime', title: 'Minimum sipariş', text: `${formatTL(minOrder)} ve üzeri siparişleri teslim ediyoruz.` },
    {
      icon: IconMotorbike,
      color: 'forest',
      title: 'Motor kurye',
      text: `${formatTL(motorFree)} üzeri ÜCRETSİZ, altındaki siparişlerde teslimat ücreti ${formatTL(motorFee)}.`,
    },
    {
      icon: IconCar,
      color: 'lime',
      title: 'Araçla teslimat',
      text: `${carKg} kg üzeri siparişler araçla gelir. Ücret ${formatTL(carFee)}, ${formatTL(carFree)} üzeri ücretsiz.`,
    },
    { icon: IconClock, color: 'forest', title: 'Teslim süresi', text: `Ortalama ${s.avgDeliveryMinutes ?? 40} dakika. ${s.workingHours ?? ''}`.trim() },
  ]

  return (
    <>
      <PageHeader image="iletisim" title="Konum & Teslimat Bölgesi" subtitle="Osmaniye Merkez’deyiz; mahallene kadar geliyoruz." crumbs={[{ label: 'Konum' }]} />
      <div className="km-container">
        <section className="km-section">
          <Grid gutter={{ base: 'md', md: 'xl' }}>
            <GridCol span={{ base: 12, md: 8 }}>
              <MapView points={[{ lat, lng, kind: 'store', label: s.storeName ?? 'Köşk Manav' }]} height={440} />
            </GridCol>
            <GridCol span={{ base: 12, md: 4 }}>
              <Paper p="lg" withBorder h="100%">
                <Stack gap="md" h="100%" justify="space-between">
                  <div>
                    <Group gap="sm" wrap="nowrap" mb="sm">
                      <ThemeIcon size={46} radius="md" color="lime" variant="light">
                        <IconMapPin size={24} color="#269a45" />
                      </ThemeIcon>
                      <Text fw={900} fz="lg" c="forest.8">
                        {s.storeName ?? 'Köşk Manav'}
                      </Text>
                    </Group>
                    <Text style={{ whiteSpace: 'pre-line' }}>{s.address}</Text>
                    {s.workingHours && (
                      <Group gap={6} mt="sm" c="dimmed">
                        <IconClock size={16} />
                        <Text fz="sm">{s.workingHours}</Text>
                      </Group>
                    )}
                  </div>
                  <Button
                    component="a"
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="md"
                    leftSection={<IconDirections size={20} />}
                    fullWidth
                  >
                    Yol tarifi al
                  </Button>
                </Stack>
              </Paper>
            </GridCol>
          </Grid>
        </section>

        <section className="km-section" style={{ paddingTop: 0 }}>
          <Title order={2} c="forest.8" fz={{ base: 22, sm: 28 }} mb={6}>
            Teslimat yaptığımız mahalleler
          </Title>
          <Text c="dimmed" mb="md">
            Osmaniye Merkez’deki şu mahallelere teslimat yapıyoruz. Mahallen listede yoksa{' '}
            <LinkAnchor href="/iletisim" c="forest.7" fw={700}>
              bize yaz
            </LinkAnchor>
            , ekleyelim.
          </Text>
          <Group gap="xs">
            {neighborhoods.map((n) => (
              <Badge key={n} size="lg" radius="xl" variant="light" color="forest" tt="none" fw={700} leftSection="📍">
                {n}
              </Badge>
            ))}
          </Group>
        </section>

        <section className="km-section" style={{ paddingTop: 0 }}>
          <Title order={2} c="forest.8" fz={{ base: 22, sm: 28 }} mb="md">
            Teslimat kuralları
          </Title>
          <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
            {rules.map((r) => (
              <Paper key={r.title} p="lg" withBorder style={{ borderColor: 'var(--km-border)' }}>
                <ThemeIcon size={48} radius="xl" color={r.color} variant={r.color === 'lime' ? 'filled' : 'light'} mb="sm">
                  <r.icon size={26} color={r.color === 'lime' ? '#1f7f39' : undefined} />
                </ThemeIcon>
                <Text fw={800} c="forest.8">
                  {r.title}
                </Text>
                <Text fz="sm" c="dimmed" mt={4}>
                  {r.text}
                </Text>
              </Paper>
            ))}
          </SimpleGrid>
        </section>
      </div>
    </>
  )
}
