import { Anchor, Grid, GridCol, Group, Paper, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconBrandWhatsapp, IconClock, IconMail, IconMapPin, IconPhone } from '@tabler/icons-react'
import type { Metadata } from 'next'

import { ContactForm } from '@/components/forms/ContactForm'
import { MapView } from '@/components/map/Map'
import { pageMetadata } from '@/components/seo/site'
import { LinkAnchor } from '@/components/ui/links'
import { PageHeader } from '@/components/ui/PageHeader'
import { getSiteSettings } from '@/lib/data'
import { DEFAULT_STORE_LOCATION } from '@/shared/constants'

export const revalidate = 300

export const metadata: Metadata = {
  ...pageMetadata({ path: '/iletisim' }),
  title: 'İletişim',
  description: 'Köşk Manav iletişim bilgileri: telefon, WhatsApp, e-posta, adres ve çalışma saatleri. Osmaniye Merkez.',
}

export default async function ContactPage() {
  const s = await getSiteSettings()
  const tel = (s.phone ?? '').replace(/[^\d+]/g, '')
  const lat = s.storeLat ?? DEFAULT_STORE_LOCATION.lat
  const lng = s.storeLng ?? DEFAULT_STORE_LOCATION.lng

  const items = [
    s.phone && { icon: IconPhone, label: 'Telefon', value: s.phone, href: `tel:${tel}` },
    s.whatsapp && { icon: IconBrandWhatsapp, label: 'WhatsApp', value: 'WhatsApp’tan yazın', href: `https://wa.me/${s.whatsapp}` },
    s.email && { icon: IconMail, label: 'E-posta', value: s.email, href: `mailto:${s.email}` },
    s.address && { icon: IconMapPin, label: 'Adres', value: s.address },
    s.workingHours && { icon: IconClock, label: 'Çalışma saatleri', value: s.workingHours },
  ].filter(Boolean) as { icon: typeof IconPhone; label: string; value: string; href?: string }[]

  return (
    <>
      <PageHeader image="iletisim" title="İletişim" subtitle="Telefon, WhatsApp ya da form — size en kolay hangisiyse." crumbs={[{ label: 'İletişim' }]} />
      <div className="km-container">
        <section className="km-section">
          <Grid gutter={{ base: 'md', md: 'xl' }}>
            <GridCol span={{ base: 12, md: 5 }}>
              <Stack gap="sm">
                {items.map((it) => (
                  <Paper key={it.label} p="md" withBorder style={{ borderColor: 'var(--km-border)' }}>
                    <Group wrap="nowrap">
                      <ThemeIcon size={46} radius="md" color={it.label === 'WhatsApp' ? 'green' : 'lime'} variant="light">
                        <it.icon size={24} color={it.label === 'WhatsApp' ? '#2f9e44' : '#269a45'} />
                      </ThemeIcon>
                      <div style={{ minWidth: 0 }}>
                        <Text fz="xs" c="dimmed" fw={600}>
                          {it.label}
                        </Text>
                        {it.href ? (
                          <Anchor
                            href={it.href}
                            target={it.href.startsWith('http') ? '_blank' : undefined}
                            rel={it.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                            fw={800}
                            c="forest.8"
                            style={{ wordBreak: 'break-word' }}
                          >
                            {it.value}
                          </Anchor>
                        ) : (
                          <Text fw={800} c="forest.8" style={{ whiteSpace: 'pre-line' }}>
                            {it.value}
                          </Text>
                        )}
                      </div>
                    </Group>
                  </Paper>
                ))}
                <Text fz="sm" c="dimmed" mt="xs">
                  Toplu / esnaf siparişleri için{' '}
                  <LinkAnchor href="/toplu-siparis" fw={700} c="forest.7" fz="sm">
                    teklif formunu
                  </LinkAnchor>{' '}
                  kullanabilirsiniz.
                </Text>
              </Stack>
            </GridCol>
            <GridCol span={{ base: 12, md: 7 }}>
              <ContactForm />
            </GridCol>
          </Grid>
        </section>

        <section className="km-section" style={{ paddingTop: 0 }}>
          <Title order={2} fz={22} c="forest.8" mb="md">
            Bizi haritada bulun
          </Title>
          <MapView points={[{ lat, lng, kind: 'store', label: s.storeName ?? 'Köşk Manav' }]} height={380} />
        </section>
      </div>
    </>
  )
}
