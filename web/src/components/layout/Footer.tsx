import { Anchor, Box, Group, SimpleGrid, Stack, Text } from '@mantine/core'
import { IconBrandInstagram, IconBrandWhatsapp, IconClock, IconMail, IconMapPin, IconPhone } from '@tabler/icons-react'
import { LinkAnchor } from '@/components/ui/links'

import { Logo } from '@/components/Logo'
import { getCategories, getSiteSettings } from '@/lib/data'

const col = (title: string, links: { href: string; label: string }[]) => (
  <Stack gap={8}>
    <Text fw={800} c="forest.7" fz="sm" tt="uppercase" lts={0.5}>
      {title}
    </Text>
    {links.map((l) => (
      <LinkAnchor key={l.href} href={l.href} c="dark.5" fz="sm" underline="hover">
        {l.label}
      </LinkAnchor>
    ))}
  </Stack>
)

export async function Footer() {
  const [s, categories] = await Promise.all([getSiteSettings(), getCategories()])
  return (
    <Box component="footer" bg="#f4faf6" c="dark.7" mt={60} style={{ borderTop: '1px solid var(--km-border)' }}>
      <div className="km-container">
        <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing={36} py={52}>
          <Stack gap="md">
            <Logo size={46} />
            <Text fz="sm" c="dimmed" maw={300}>
              Osmaniye Merkez&apos;in online manavı. Halden ve yerel üreticiden günlük gelen meyve-sebze, motor kurye ile kapınıza; büyük siparişler araçla.
            </Text>
            <Group gap="xs">
              {s.social?.instagram && (
                <Anchor href={s.social.instagram} target="_blank" c="forest.7" aria-label="Instagram">
                  <IconBrandInstagram />
                </Anchor>
              )}
              {s.whatsapp && (
                <Anchor href={`https://wa.me/${s.whatsapp}`} target="_blank" c="forest.7" aria-label="WhatsApp">
                  <IconBrandWhatsapp />
                </Anchor>
              )}
            </Group>
          </Stack>
          {col('Kurumsal', [
            { href: '/hakkimizda', label: 'Hakkımızda' },
            { href: '/konum', label: 'Konum & Teslimat Bölgesi' },
            { href: '/iletisim', label: 'İletişim' },
            { href: '/sss', label: 'Sıkça Sorulan Sorular' },
            { href: '/sayfa/mesafeli-satis-sozlesmesi', label: 'Mesafeli Satış Sözleşmesi' },
            { href: '/sayfa/iade', label: 'İptal ve İade' },
            { href: '/sayfa/gizlilik', label: 'Gizlilik & KVKK' },
            { href: '/gorsel-kaynaklari', label: 'Görsel Kaynakları' },
          ])}
          {col('Alışveriş', [
            ...categories.map((c) => ({ href: `/kategori/${c.slug}`, label: c.name })),
            { href: '/mevsim-meyveleri', label: 'Mevsim Meyveleri' },
            { href: '/kampanyalar', label: 'Kampanyalar' },
            { href: '/toplu-siparis', label: 'Toplu / Esnaf Siparişi' },
            { href: '/siparis-takip', label: 'Sipariş & Kurye Takip' },
          ])}
          <Stack gap={10}>
            <Text fw={800} c="forest.7" fz="sm" tt="uppercase" lts={0.5}>
              İletişim
            </Text>
            <Group gap={8} wrap="nowrap" align="flex-start" fz="sm">
              <IconMapPin size={18} style={{ flexShrink: 0 }} /> <Text fz="sm">{s.address}</Text>
            </Group>
            <Group gap={8} fz="sm">
              <IconPhone size={18} /> <Anchor href={`tel:${(s.phone ?? '').replace(/[^\d+]/g, '')}`} c="forest.7" fz="sm">{s.phone}</Anchor>
            </Group>
            <Group gap={8} fz="sm">
              <IconMail size={18} /> <Anchor href={`mailto:${s.email}`} c="forest.7" fz="sm">{s.email}</Anchor>
            </Group>
            <Group gap={8} fz="sm">
              <IconClock size={18} /> <Text fz="sm">{s.workingHours}</Text>
            </Group>
            <Box mt="xs" p="sm" style={{ border: '1px dashed #b9e1c7', borderRadius: 12 }}>
              <Text fz="xs" c="forest.8">💵 Kapıda nakit • 💳 Kapıda kredi kartı</Text>
            </Box>
          </Stack>
        </SimpleGrid>
        <Group justify="space-between" py="md" style={{ borderTop: '1px solid var(--km-border)' }} fz="xs" c="dimmed">
          <Text fz="xs">© {new Date().getFullYear()} Köşk Manav — Osmaniye</Text>
          <Text fz="xs">Sadece Osmaniye Merkez&apos;e teslimat yapılmaktadır.</Text>
        </Group>
      </div>
    </Box>
  )
}
