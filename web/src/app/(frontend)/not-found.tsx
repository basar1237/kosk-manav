import { Group, Stack, Text, Title } from '@mantine/core'
import type { Metadata } from 'next'

import { LinkAnchor, LinkButton } from '@/components/ui/links'

export const metadata: Metadata = { title: 'Sayfa bulunamadı', robots: { index: false } }

export default function NotFound() {
  return (
    <div className="km-container">
      <Stack align="center" ta="center" gap="sm" py={{ base: 60, sm: 100 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/headers/mevsim.jpg" alt="" width={220} height={220} style={{ borderRadius: '50%', objectFit: 'cover' }} />
        <Text fw={900} fz={{ base: 56, sm: 80 }} c="lime.6" lh={1}>
          404
        </Text>
        <Title order={1} fz={{ base: 24, sm: 32 }} c="forest.8">
          Aradığın sayfa tezgâhta yok
        </Title>
        <Text c="dimmed" maw={460}>
          Bu sayfa kaldırılmış, adı değişmiş ya da hiç var olmamış olabilir. Ama taze ürünler hâlâ yerinde!
        </Text>
        <Group justify="center" mt="md">
          <LinkButton href="/" size="md">
            Ana sayfaya dön
          </LinkButton>
          <LinkButton href="/urunler" size="md" variant="light">
            Ürünlere göz at
          </LinkButton>
        </Group>
        <Group gap="lg" mt="lg" justify="center">
          <LinkAnchor href="/kampanyalar" c="forest.7" fz="sm" fw={700}>
            Kampanyalar
          </LinkAnchor>
          <LinkAnchor href="/siparis-takip" c="forest.7" fz="sm" fw={700}>
            Sipariş takip
          </LinkAnchor>
          <LinkAnchor href="/iletisim" c="forest.7" fz="sm" fw={700}>
            İletişim
          </LinkAnchor>
        </Group>
      </Stack>
    </div>
  )
}
