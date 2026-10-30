import { Badge, Box, Group, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconBolt, IconCar, IconHeartHandshake, IconLeaf, IconMapPin, IconMotorbike, IconShieldCheck } from '@tabler/icons-react'
import type { Metadata } from 'next'

import { pageMetadata } from '@/components/seo/site'
import { LinkButton } from '@/components/ui/links'
import { PageHeader } from '@/components/ui/PageHeader'
import { getSiteSettings } from '@/lib/data'
import { formatTL } from '@/shared/pricing'

export const revalidate = 300

export const metadata: Metadata = {
  ...pageMetadata({ path: '/hakkimizda' }),
  title: 'Hakkımızda',
  description:
    'Köşk Manav: Osmaniye Merkez’de mahallenin köşk manavı, artık online. Taze, yerel, hızlı ve güvenilir meyve-sebze alışverişi kapınızda.',
}

const VALUES = [
  { icon: IconLeaf, title: 'Taze', text: 'Ürünlerimiz her sabah halden ve yerel üreticiden gelir; dünden kalanı satmayız.' },
  { icon: IconMapPin, title: 'Yerel', text: 'Çukurova’nın bereketli topraklarında yetişen ürünleri mevsiminde tezgâha koyarız.' },
  { icon: IconBolt, title: 'Hızlı', text: 'Siparişin dakikalar içinde hazırlanır, motor kuryeyle Osmaniye Merkez’e ulaşır.' },
  { icon: IconShieldCheck, title: 'Güvenilir', text: 'Kapıda kontrol et, beğenmediğini iade et. Ödemeni ürünü gördükten sonra yap.' },
]

export default async function AboutPage() {
  const s = await getSiteSettings()
  const neighborhoodCount = s.neighborhoods?.length ?? 16
  const carKg = s.carWeightThresholdKg ?? 25

  const stats = [
    { value: `~${s.avgDeliveryMinutes ?? 40} dk`, label: 'ortalama teslimat' },
    { value: `${neighborhoodCount}`, label: 'mahalleye teslimat' },
    { value: (s.workingHours ?? 'Her gün 07:00 – 01:00').replace(/^Her gün\s*/i, ''), label: 'her gün açığız' },
    { value: '%100', label: 'kapıda ödeme' },
  ]

  return (
    <>
      <PageHeader image="hakkimizda"
        title="Hakkımızda"
        subtitle="Mahallenin köşk manavı, artık bir tık uzağınızda."
        crumbs={[{ label: 'Hakkımızda' }]}
      />

      <div className="km-container">
        {/* Hikâye */}
        <section className="km-section">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing={{ base: 'xl', md: 56 }}>
            <Stack gap="md" justify="center">
              <Badge color="lime" c="forest.9" size="lg" w="fit-content">
                Hikâyemiz
              </Badge>
              <Title order={2} c="forest.8" fz={{ base: 26, sm: 34 }} lh={1.2}>
                Köşedeki manavdan Osmaniye’nin online manavına
              </Title>
              <Text c="var(--km-muted)">
                Köşk Manav, Osmaniye Merkez’de mahalle sakinlerinin sabah ekmeğinden önce uğradığı küçük bir köşk olarak başladı. Domatesin kokusunu, karpuzun sesini bilen,
                müşterisini adıyla tanıyan bir esnaf geleneğinden geliyoruz.
              </Text>
              <Text c="var(--km-muted)">
                Zamanla “Bana bir kilo domates ayırır mısın, akşam alırım” telefonları çoğaldı. Biz de aynı tazeliği, aynı samimiyeti kapınıza getirmek için online’a geçtik. Bugün
                sitemizden ve uygulamamızdan verdiğiniz siparişler, aynı tezgâhtan özenle seçilip kuryelerimizle size ulaşıyor.
              </Text>
              <Text c="var(--km-muted)">Değişen tek şey yol: tezgâh aynı tezgâh, esnaf aynı esnaf.</Text>
            </Stack>
            <Paper
              radius="xl"
              p={{ base: 'xl', sm: 48 }}
              style={{ background: 'linear-gradient(140deg, #edfaf0, #f4fbe9)', border: 'none', display: 'grid', placeItems: 'center' }}
            >
              <Stack align="center" gap="xs">
                <Text fz={{ base: 84, sm: 120 }} lh={1}>
                  🏪🍅
                </Text>
                <Text fz={{ base: 54, sm: 72 }} lh={1}>
                  🥬🍋🍇🥕
                </Text>
                <Text fw={800} c="forest.8" mt="sm">
                  Osmaniye Merkez’den sevgiyle
                </Text>
              </Stack>
            </Paper>
          </SimpleGrid>
        </section>
      </div>

      {/* İstatistik şeridi */}
      <Box bg="forest.8" py={{ base: 28, sm: 40 }} style={{ backgroundImage: 'radial-gradient(circle at 10% 50%, rgba(143,209,79,.22), transparent 40%)' }}>
        <div className="km-container">
          <SimpleGrid cols={{ base: 2, md: 4 }} spacing="lg">
            {stats.map((st) => (
              <Stack key={st.label} gap={2} align="center" ta="center">
                <Text fw={900} fz={{ base: 26, sm: 36 }} c="lime.4" lh={1.1}>
                  {st.value}
                </Text>
                <Text fz="sm" c="rgba(255,255,255,.8)">
                  {st.label}
                </Text>
              </Stack>
            ))}
          </SimpleGrid>
        </div>
      </Box>

      <div className="km-container">
        {/* Değerler */}
        <section className="km-section">
          <Title order={2} c="forest.8" fz={{ base: 24, sm: 30 }} mb={6}>
            Değerlerimiz
          </Title>
          <Text c="dimmed" mb="lg">
            Her siparişte aynı dört sözü tutuyoruz.
          </Text>
          <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
            {VALUES.map((v) => (
              <Paper key={v.title} p="lg" withBorder style={{ borderColor: 'var(--km-border)' }}>
                <ThemeIcon size={50} radius="md" color="lime" variant="light" mb="md">
                  <v.icon size={26} color="#269a45" />
                </ThemeIcon>
                <Text fw={800} fz="lg" c="forest.8">
                  {v.title}
                </Text>
                <Text fz="sm" c="dimmed" mt={4}>
                  {v.text}
                </Text>
              </Paper>
            ))}
          </SimpleGrid>
        </section>

        {/* Teslimat */}
        <section className="km-section" style={{ paddingTop: 0 }}>
          <Title order={2} c="forest.8" fz={{ base: 24, sm: 30 }} mb={6}>
            Teslimat nasıl işliyor?
          </Title>
          <Text c="dimmed" mb="lg">
            Siparişinin büyüklüğüne göre en uygun aracı biz seçiyoruz.
          </Text>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Paper p="xl" withBorder>
              <Group wrap="nowrap" align="flex-start">
                <ThemeIcon size={56} radius="xl" color="forest">
                  <IconMotorbike size={30} />
                </ThemeIcon>
                <div>
                  <Text fw={900} fz="lg" c="forest.8">
                    Motor kurye
                  </Text>
                  <Text fz="sm" c="dimmed" mt={4}>
                    Günlük alışverişler motorla, ortalama {s.avgDeliveryMinutes ?? 40} dakikada kapında. {formatTL(s.freeDeliveryThreshold ?? 750)} üzeri siparişlerde
                    teslimat ücretsiz, altında {formatTL(s.motorDeliveryFee ?? 39.9)}.
                  </Text>
                </div>
              </Group>
            </Paper>
            <Paper p="xl" withBorder>
              <Group wrap="nowrap" align="flex-start">
                <ThemeIcon size={56} radius="xl" color="lime">
                  <IconCar size={30} color="#1f7f39" />
                </ThemeIcon>
                <div>
                  <Text fw={900} fz="lg" c="forest.8">
                    Araçla teslimat
                  </Text>
                  <Text fz="sm" c="dimmed" mt={4}>
                    {carKg} kg üzeri, kasa-çuval ve toplu siparişler araçla gelir. {formatTL(s.carFreeDeliveryThreshold ?? 2500)} üzeri araç teslimatı ücretsiz.
                  </Text>
                </div>
              </Group>
            </Paper>
          </SimpleGrid>

          <Paper mt="xl" p={{ base: 'lg', sm: 32 }} radius="xl" style={{ background: 'linear-gradient(120deg, #edfaf0, #f4fbe9)' }} withBorder>
            <Group justify="space-between" gap="lg">
              <Group wrap="nowrap" gap="md">
                <ThemeIcon size={52} radius="xl" color="forest" variant="light">
                  <IconHeartHandshake size={28} />
                </ThemeIcon>
                <div>
                  <Text fw={900} fz="lg" c="forest.8">
                    Bir de bizi deneyin
                  </Text>
                  <Text fz="sm" c="dimmed">
                    Mahallenin manavı, artık telefonunuzda.
                  </Text>
                </div>
              </Group>
              <Group>
                <LinkButton href="/urunler" size="md">
                  Alışverişe başla
                </LinkButton>
                <LinkButton href="/iletisim" size="md" variant="light">
                  Bize ulaşın
                </LinkButton>
              </Group>
            </Group>
          </Paper>
        </section>
      </div>
    </>
  )
}
