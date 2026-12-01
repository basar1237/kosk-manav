'use client'

import { ActionIcon, Box, Burger, Button, Divider, Drawer, Group, Stack, Text, UnstyledButton } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconClock, IconHeart, IconMapPin, IconPhone, IconShoppingBag, IconUser } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import { Logo } from '@/components/Logo'
import { ActiveOrderBar } from '@/components/shop/ActiveOrderBar'
import { CartDrawer } from '@/components/shop/CartDrawer'
import { useHydrated } from '@/lib/useHydrated'
import { formatTL, type PricingSettings } from '@/shared/pricing'
import { isOpenNow, type OpeningHour } from '@/shared/schedule'
import { useCart } from '@/store/cart'
import { useCartUi } from '@/store/cartUi'

import { BottomNav } from './BottomNav'
import { SearchBox, type SearchItem } from './SearchBox'

type Cat = { name: string; slug: string; emoji: string; image: string | null }

type Props = {
  announcement: string
  phone: string
  etaMinutes: number
  openingHours: OpeningHour[]
  pricing: PricingSettings
  categories: Cat[]
  searchItems: SearchItem[]
}

const EXTRA_LINKS = [
  { href: '/mevsim-meyveleri', label: 'Mevsimde', emoji: '🍉' },
  { href: '/kampanyalar', label: 'Kampanyalar', emoji: '🏷️' },
  { href: '/toplu-siparis', label: 'Toplu Sipariş', emoji: '🚚' },
]

const INFO_LINKS = [
  { href: '/siparis-takip', label: 'Sipariş Takip' },
  { href: '/hakkimizda', label: 'Hakkımızda' },
  { href: '/konum', label: 'Konum & Teslimat Bölgesi' },
  { href: '/iletisim', label: 'İletişim' },
  { href: '/sss', label: 'Sıkça Sorulan Sorular' },
]

/** Açık/kapalı durumu dakikada bir yenilenir (SSR'da gösterilmez → hydration farkı olmaz) */
function useOpenNow(openingHours: OpeningHour[]) {
  const mounted = useHydrated()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])
  return mounted ? isOpenNow(openingHours, new Date(now)) : null
}

/** "📍 Osmaniye Merkez · 30–40 dk" teslimat göstergesi (kapalıyken "Şu an kapalı") */
function DeliveryPill({ etaMinutes, open, compact = false }: { etaMinutes: number; open: boolean | null; compact?: boolean }) {
  const eta = `${Math.max(etaMinutes - 10, 15)}–${etaMinutes} dk`
  return (
    <Link
      href="/konum"
      className="km-deliv"
      data-compact={compact || undefined}
      data-closed={open === false || undefined}
      aria-label={`Teslimat: Osmaniye Merkez, ${open === false ? 'şu an kapalı' : eta}`}
    >
      {!compact && (
        <>
          <span className="km-deliv-icon">
            <IconMapPin size={18} stroke={2.2} />
          </span>
          <span className="km-deliv-text">
            <small>Teslimat adresi</small>
            <b>Osmaniye Merkez</b>
          </span>
        </>
      )}
      <span className="km-deliv-eta">
        {compact ? <IconMapPin size={14} stroke={2.4} /> : <IconClock size={13} stroke={2.4} />}
        {open === false ? 'Kapalı' : eta}
      </span>
    </Link>
  )
}

function CartButton() {
  const items = useCart((s) => s.items)
  const open = useCartUi((s) => s.open)
  const mounted = useHydrated()
  const count = mounted ? items.length : 0
  const total = mounted ? items.reduce((s, i) => s + i.price * i.quantity, 0) : 0
  return (
    <UnstyledButton onClick={open} className="km-cartbtn" data-filled={count > 0 || undefined} aria-label={count ? `Sepetim, ${count} ürün` : 'Sepetim'}>
      <span className="km-cartbtn-icon">
        <IconShoppingBag size={20} stroke={2} />
        {count > 0 && <span className="km-cartbtn-badge">{count}</span>}
      </span>
      <span className="km-cartbtn-text">{count > 0 ? formatTL(total) : 'Sepetim'}</span>
    </UnstyledButton>
  )
}

export function HeaderClient({ announcement, phone, etaMinutes, openingHours, pricing, categories, searchItems }: Props) {
  const [opened, { toggle, close }] = useDisclosure(false)
  const { customer } = useAuth()
  const pathname = usePathname()
  const open = useOpenNow(openingHours)

  useEffect(() => close(), [pathname, close])

  return (
    <>
      <Box component="header" className="km-header">
        {announcement && <div className="km-announce">{announcement}</div>}
        <div className="km-header-main">
          <div className="km-container">
            <div className="km-header-row">
              <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
                <Link href="/" aria-label="Köşk Manav ana sayfa" className="km-logo-link">
                  <Logo size={42} />
                </Link>
                <Box visibleFrom="lg">
                  <DeliveryPill etaMinutes={etaMinutes} open={open} />
                </Box>
              </Group>

              <Box className="km-header-search" visibleFrom="sm">
                <SearchBox items={searchItems} placeholder="Domates, karpuz, maydanoz ara…" />
              </Box>

              <Group gap={6} wrap="nowrap">
                <Link href={customer ? '/hesabim' : '/giris'} className="km-hbtn km-hbtn-label" data-desktop>
                  <IconUser size={21} stroke={1.8} />
                  <span>{customer ? customer.name.split(' ')[0] : 'Giriş yap'}</span>
                </Link>
                <ActionIcon component={Link} href="/favorilerim" variant="subtle" color="dark" size={42} radius="xl" aria-label="Favorilerim">
                  <IconHeart size={22} stroke={1.8} />
                </ActionIcon>
                <Box visibleFrom="md">
                  <CartButton />
                </Box>
                <Burger opened={opened} onClick={toggle} hiddenFrom="md" size="sm" aria-label="Menü" />
              </Group>
            </div>

            <div className="km-header-mobile">
              <DeliveryPill etaMinutes={etaMinutes} open={open} compact />
              <SearchBox items={searchItems} placeholder="Ürün ara…" size="sm" />
            </div>
          </div>
        </div>

        <nav className="km-catnav" aria-label="Kategoriler">
          <div className="km-container">
            <div className="km-catnav-row km-chip-scroll">
              {categories.map((c) => {
                const active = pathname === `/kategori/${c.slug}`
                return (
                  <Link key={c.slug} href={`/kategori/${c.slug}`} className="km-catchip" data-active={active || undefined}>
                    <span className="km-catchip-img">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {c.image ? <img src={c.image} alt="" /> : c.emoji}
                    </span>
                    {c.name}
                  </Link>
                )
              })}
              <span className="km-catnav-sep" aria-hidden />
              {EXTRA_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="km-catchip km-catchip-extra" data-active={pathname.startsWith(l.href) || undefined}>
                  <span aria-hidden>{l.emoji}</span>
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </nav>
        <ActiveOrderBar />
      </Box>

      <Drawer opened={opened} onClose={close} size="85%" title={<Logo size={36} />} padding="md" zIndex={400}>
        <Stack gap={4}>
          <Text fz="xs" fw={800} c="dimmed" tt="uppercase" mt="xs">
            Kategoriler
          </Text>
          {categories.map((c) => (
            <Button key={c.slug} component={Link} href={`/kategori/${c.slug}`} variant="subtle" color="dark" justify="flex-start" size="md" fw={600}>
              {c.emoji} {c.name}
            </Button>
          ))}
          <Divider my="xs" />
          {EXTRA_LINKS.map((l) => (
            <Button key={l.href} component={Link} href={l.href} variant="light" color="forest" justify="flex-start" size="md">
              {l.emoji} {l.label}
            </Button>
          ))}
          <Divider my="xs" />
          {INFO_LINKS.map((l) => (
            <Button key={l.href} component={Link} href={l.href} variant="subtle" color="gray" justify="flex-start">
              {l.label}
            </Button>
          ))}
          {phone && (
            <Button component="a" href={`tel:${phone.replace(/\s|\(|\)/g, '')}`} mt="md" leftSection={<IconPhone size={18} />} color="forest" variant="light">
              {phone}
            </Button>
          )}
          <Group gap={6} c="dimmed" fz="sm" mt="xs">
            <IconMapPin size={16} /> Sadece Osmaniye Merkez
          </Group>
        </Stack>
      </Drawer>

      <CartDrawer pricing={pricing} />
      <BottomNav pricing={pricing} />
    </>
  )
}
