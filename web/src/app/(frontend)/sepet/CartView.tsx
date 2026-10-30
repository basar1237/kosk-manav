'use client'

import { ActionIcon, Badge, Box, Button, Checkbox, Grid, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { IconArrowRight, IconMinus, IconPlus, IconTicket, IconTrash } from '@tabler/icons-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { BannerSlide, type BannerData } from '@/components/shop/HeroCarousel'
import { OrderSummary } from '@/components/shop/OrderSummary'
import { LinkButton } from '@/components/ui/links'
import { useHydrated } from '@/lib/useHydrated'
import { useQuote } from '@/lib/useQuote'
import { UNITS } from '@/shared/constants'
import { normalizeCouponCode } from '@/shared/coupon'
import { formatTL } from '@/shared/pricing'
import { useCart } from '@/store/cart'

export function CartView({ banner, freeThreshold }: { banner: BannerData | null; freeThreshold: number }) {
  const mounted = useHydrated()
  const { items, increment, remove, couponCode, setCoupon, forceCar, setForceCar, clear } = useCart()
  const { quote, couponError, errors } = useQuote()
  const [couponInput, setCouponInput] = useState(couponCode)
  const [couponMsg, setCouponMsg] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  // Kupon sadece sunucu geçerli derse sepete kaydedilir; geçersiz kod sepette kalıp ödemeyi engellemez
  const applyCoupon = async () => {
    const code = normalizeCouponCode(couponInput)
    setCouponMsg(null)
    if (!code) {
      setCoupon('')
      return
    }
    setChecking(true)
    try {
      const res = await fetch('/api/orders/quote', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })), couponCode: code, forceCar }),
      })
      const j = await res.json()
      if (j.couponError) {
        setCouponMsg(j.couponError)
        setCoupon('')
      } else {
        setCoupon(code)
      }
    } catch {
      setCouponMsg('Bağlantı hatası, tekrar deneyin')
    } finally {
      setChecking(false)
    }
  }

  // Daha önce kaydedilmiş ama artık geçersiz kupon varsa sessizce kaldır:
  // mesaj render sırasında yerel state'e yazılır, kuponun sepetten silinmesi effect'te (dış store)
  const staleCoupon = Boolean(couponCode && couponError)
  if (staleCoupon && couponMsg !== couponError) setCouponMsg(couponError)
  useEffect(() => {
    if (staleCoupon) setCoupon('')
  }, [staleCoupon, setCoupon])

  if (!mounted) return <Box h={400} />

  if (!items.length) {
    return (
      <Stack align="center" py={80} gap="md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/headers/giris.jpg" alt="" width={220} height={220} style={{ borderRadius: '50%', objectFit: 'cover' }} />
        <Title order={2} c="forest.8">
          Sepetin boş
        </Title>
        <Text c="dimmed">Taze meyve-sebzeler seni bekliyor.</Text>
        <LinkButton href="/urunler" size="lg">
          Alışverişe Başla
        </LinkButton>
      </Stack>
    )
  }

  const lineOf = (id: string | number) => quote.lines.find((l) => String(l.productId) === String(id))

  return (
    <Grid gutter="xl">
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Stack gap="sm">
          {errors.map((e) => (
            <Paper key={e} p="sm" bg="red.0" c="red.8">
              {e}
            </Paper>
          ))}
          {items.map((i) => {
            const line = lineOf(i.productId)
            return (
              <Paper key={i.productId} p="sm" withBorder>
                <Group wrap="nowrap" gap="md">
                  <Link href={`/urun/${i.slug}`}>
                    <Box w={72} h={72} bg="forest.0" style={{ borderRadius: 14, display: 'grid', placeItems: 'center', fontSize: 40, overflow: 'hidden', flexShrink: 0 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {i.image ? <img src={i.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : i.emoji}
                    </Box>
                  </Link>
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text fw={700} lineClamp={1}>
                      {i.name}
                    </Text>
                    {line?.approxNote && (
                      <Text fz="xs" c="dimmed" lineClamp={1}>
                        {line.approxNote}
                      </Text>
                    )}
                    <Group gap={6}>
                      <Text fz="sm" c="dimmed">
                        {formatTL(line?.effectiveUnitPrice ?? i.price)} / {UNITS[i.unit].label}
                      </Text>
                      {line?.bulkApplied && (
                        <Badge size="xs" color="lime" c="forest.9">
                          Toplu fiyat
                        </Badge>
                      )}
                    </Group>
                    <Group mt={6} gap={6} wrap="nowrap">
                      <ActionIcon variant="light" color="forest" radius="xl" onClick={() => increment(i.productId, -1)} aria-label="Azalt">
                        <IconMinus size={14} />
                      </ActionIcon>
                      <Text fw={800} miw={64} ta="center" fz="sm">
                        {i.quantity.toLocaleString('tr-TR')} {UNITS[i.unit].label}
                      </Text>
                      <ActionIcon color="forest" radius="xl" onClick={() => increment(i.productId, 1)} aria-label="Arttır">
                        <IconPlus size={14} />
                      </ActionIcon>
                    </Group>
                  </Box>
                  <Stack align="flex-end" gap={4}>
                    <Text fw={900} c="forest.8">
                      {formatTL(line?.lineTotal ?? i.price * i.quantity)}
                    </Text>
                    <ActionIcon variant="subtle" color="red" onClick={() => remove(i.productId)} aria-label="Kaldır">
                      <IconTrash size={18} />
                    </ActionIcon>
                  </Stack>
                </Group>
              </Paper>
            )
          })}
          <Group justify="space-between">
            <Button variant="subtle" color="gray" size="xs" onClick={clear} leftSection={<IconTrash size={14} />}>
              Sepeti boşalt
            </Button>
            <LinkButton href="/urunler" variant="subtle" size="xs">
              + Ürün eklemeye devam et
            </LinkButton>
          </Group>
          {banner && (
            <BannerSlide b={banner} compact />
          )}
        </Stack>
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 4 }}>
        <OrderSummary quote={quote} freeThreshold={freeThreshold}>
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <TextInput
              placeholder="Kupon kodu"
              value={couponInput}
              onChange={(e) => setCouponInput(normalizeCouponCode(e.currentTarget.value))}
              leftSection={<IconTicket size={16} />}
              style={{ flex: 1 }}
              size="sm"
              error={couponMsg ?? undefined}
            />
            <Button size="sm" variant="light" loading={checking} onClick={applyCoupon}>
              Uygula
            </Button>
          </Group>
          {couponCode && !couponError && quote.discountSource === 'coupon' && (
            <Text fz="xs" c="green.8" fw={700}>
              ✓ {couponCode} uygulandı
            </Text>
          )}
          {couponCode && !couponError && quote.discountSource !== 'coupon' && (
            <Text fz="xs" c="dimmed">
              Kupon geçerli, ancak sepetinize daha avantajlı bir indirim uygulandı.
            </Text>
          )}
          <Checkbox
            checked={forceCar}
            onChange={(e) => setForceCar(e.currentTarget.checked)}
            label="Büyük/hacimli sipariş — araçla gönderilsin"
            color="forest"
            size="sm"
          />
          <LinkButton href="/odeme" size="lg" fullWidth rightSection={<IconArrowRight size={18} />} disabled={quote.belowMinimum} color="forest">
            Siparişi Tamamla
          </LinkButton>
          <Text fz="xs" c="dimmed" ta="center">
            💵 Kapıda nakit • 💳 Kapıda kredi kartı
          </Text>
        </OrderSummary>
      </Grid.Col>
    </Grid>
  )
}
