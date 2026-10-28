'use client'

import { ActionIcon, Badge, Box, Burger, Button, Divider, Drawer, Group, Stack, Text, TextInput, UnstyledButton } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconMapPin, IconPhone, IconSearch, IconShoppingBag, IconTruckDelivery, IconUser } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import { Logo } from '@/components/Logo'
import { formatTL } from '@/shared/pricing'
import { useCart } from '@/store/cart'

type Props = { announcement: string; phone: string; categories: { name: string; slug: string; emoji: string }[] }

const EXTRA_LINKS = [
  { href: '/mevsim-meyveleri', label: '🍉 Mevsimde' },
  { href: '/kampanyalar', label: '🏷️ Kampanyalar' },
  { href: '/toplu-siparis', label: '🚚 Toplu Sipariş' },
]

const INFO_LINKS = [
  { href: '/hakkimizda', label: 'Hakkımızda' },
  { href: '/konum', label: 'Konum' },
  { href: '/iletisim', label: 'İletişim' },
  { href: '/sss', label: 'S.S.S.' },
  { href: '/siparis-takip', label: 'Sipariş Takip' },
]

function CartButton() {
  const items = useCart((s) => s.items)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const count = mounted ? items.length : 0
  const total = mounted ? items.reduce((s, i) => s + i.price * i.quantity, 0) : 0
  return (
    <Button
      component={Link}
      href="/sepet"
      color="forest"
      leftSection={<IconShoppingBag size={20} />}
      rightSection={count > 0 ? <Badge color="lime" c="forest.9" size="sm" circle>{count}</Badge> : null}
      px={{ base: 12, sm: 18 }}
    >
      <Text span fw={700} visibleFrom="xs">{count > 0 ? formatTL(total) : 'Sepetim'}</Text>
    </Button>
  )
}

export function HeaderClient({ announcement, phone, categories }: Props) {
  const [opened, { toggle, close }] = useDisclosure(false)
  const { customer } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [q, setQ] = useState('')

  useEffect(() => close(), [pathname, close])

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(q.trim() ? `/urunler?q=${encodeURIComponent(q.trim())}` : '/urunler')
  }

  return (
    <Box component="header" style={{ position: 'sticky', top: 0, zIndex: 200 }}>
      {announcement && (
        <Box bg="forest.6" c="white" py={6} px="md" ta="center" fz={13} fw={700}>
          {announcement}
        </Box>
      )}
      <Box bg="white" style={{ borderBottom: '1px solid var(--km-border)' }}>
        <div className="km-container">
          <Group h={76} justify="space-between" wrap="nowrap" gap="md">
            <Group gap="xs" wrap="nowrap">
              <Burger opened={opened} onClick={toggle} hiddenFrom="md" size="sm" aria-label="Menü" />
              <Link href="/" aria-label="Köşk Manav ana sayfa">
                <Logo size={44} />
              </Link>
            </Group>

            <Box component="form" onSubmit={onSearch} style={{ flex: 1, maxWidth: 520 }} visibleFrom="sm">
              <TextInput
                value={q}
                onChange={(e) => setQ(e.currentTarget.value)}
                placeholder="Domates, karpuz, maydanoz ara..."
                leftSection={<IconSearch size={18} />}
                radius="xl"
                size="md"
                styles={{ input: { background: '#f3f7f4', border: '1px solid transparent' } }}
              />
            </Box>

            <Group gap="xs" wrap="nowrap">
              <Button
                component={Link}
                href={customer ? '/hesabim' : '/giris'}
                variant="subtle"
                color="forest"
                leftSection={<IconUser size={20} />}
                visibleFrom="sm"
              >
                {customer ? customer.name.split(' ')[0] : 'Giriş Yap'}
              </Button>
              <ActionIcon component={Link} href={customer ? '/hesabim' : '/giris'} variant="subtle" color="forest" size="lg" hiddenFrom="sm" aria-label="Hesabım">
                <IconUser size={22} />
              </ActionIcon>
              <CartButton />
            </Group>
          </Group>

          <Box component="form" onSubmit={onSearch} pb="sm" hiddenFrom="sm">
            <TextInput value={q} onChange={(e) => setQ(e.currentTarget.value)} placeholder="Ürün ara..." leftSection={<IconSearch size={18} />} radius="xl" />
          </Box>
        </div>
      </Box>

      <Box bg="white" visibleFrom="md" style={{ borderBottom: '1px solid var(--km-border)', boxShadow: '0 6px 16px -14px rgba(15,61,46,.4)' }}>
        <div className="km-container">
          <Group h={48} gap={4} wrap="nowrap" className="km-chip-scroll">
            {categories.map((c) => (
              <UnstyledButton key={c.slug} component={Link} href={`/kategori/${c.slug}`} px="sm" py={6} style={{ borderRadius: 999, whiteSpace: 'nowrap' }} fw={600} fz={14} c="forest.8">
                {c.name}
              </UnstyledButton>
            ))}
            <Divider orientation="vertical" mx={6} />
            {EXTRA_LINKS.map((l) => (
              <UnstyledButton key={l.href} component={Link} href={l.href} px="sm" py={6} fw={700} fz={14} c="forest.6" style={{ whiteSpace: 'nowrap' }}>
                {l.label}
              </UnstyledButton>
            ))}
            <Group gap={6} ml="auto" wrap="nowrap" c="forest.7" fz={13} fw={600} style={{ whiteSpace: 'nowrap' }}>
              <IconTruckDelivery size={18} /> Osmaniye Merkez&apos;e teslimat
            </Group>
          </Group>
        </div>
      </Box>

      <Drawer opened={opened} onClose={close} size="85%" title={<Logo size={36} />} padding="md">
        <Stack gap={4}>
          <Text fz="xs" fw={800} c="dimmed" tt="uppercase" mt="xs">Kategoriler</Text>
          {categories.map((c) => (
            <Button key={c.slug} component={Link} href={`/kategori/${c.slug}`} variant="subtle" color="forest" justify="flex-start" size="md">
              {c.emoji} {c.name}
            </Button>
          ))}
          <Divider my="xs" />
          {EXTRA_LINKS.map((l) => (
            <Button key={l.href} component={Link} href={l.href} variant="light" color="forest" justify="flex-start" size="md">
              {l.label}
            </Button>
          ))}
          <Divider my="xs" />
          {INFO_LINKS.map((l) => (
            <Button key={l.href} component={Link} href={l.href} variant="subtle" color="gray" justify="flex-start">
              {l.label}
            </Button>
          ))}
          {phone && (
            <Button component="a" href={`tel:${phone.replace(/\s|\(|\)/g, '')}`} mt="md" leftSection={<IconPhone size={18} />} color="lime" c="forest.9">
              {phone}
            </Button>
          )}
          <Group gap={6} c="dimmed" fz="sm" mt="xs">
            <IconMapPin size={16} /> Sadece Osmaniye Merkez
          </Group>
        </Stack>
      </Drawer>
    </Box>
  )
}
