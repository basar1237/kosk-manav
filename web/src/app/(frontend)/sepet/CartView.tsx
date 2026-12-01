'use client'

import { ActionIcon, Badge, Box, Button, Checkbox, Grid, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { IconArrowRight, IconMinus, IconPlus, IconTicket, IconTrash } from '@tabler/icons-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { FreeDeliveryProgress } from '@/components/shop/FreeDeliveryProgress'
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
      <Stack align="center" py={{ base: 48, sm: 80 }} gap="sm" ta="center">
        <div className="km-empty-icon">🧺</div>
        <Title order={2} fz={24}>
          Sepetin boş
        </Title>
        <Text c="dimmed">Taze meyve ve sebzeler seni bekliyor.</Text>
        <LinkButton href="/urunler" size="lg" mt="xs">
          Alışverişe başla
        </LinkButton>
      </Stack>
    )
  }

  const lineOf = (id: string | number) => quote.lines.find((l) => String(l.productId) === String(id))
  void freeThreshold

  return (
    <>
      <Grid gutter={{ base: 'md', md: 'xl' }}>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack gap="md">
            <div className="km-panel" style={{ padding: '14px 18px' }}>
              <FreeDeliveryProgress quote={quote} />
            </div>
            {errors.map((e) => (
              <Paper key={e} p="sm" bg="red.0" c="red.8">
                {e}
              </Paper>
            ))}
            <div className="km-panel" style={{ padding: '4px 18px' }}>
              {items.map((i) => {
                const line = lineOf(i.productId)
                return (
                  <Group key={i.productId} wrap="nowrap" gap="md" py="md" className="km-line" align="center">
                    <Link href={`/urun/${i.slug}`} className="km-line-img" style={{ width: 76, height: 76 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {i.image ? <img src={i.image} alt="" /> : <span>{i.emoji}</span>}
                    </Link>
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Text fw={700} lineClamp={1} component={Link} href={`/urun/${i.slug}`}>
                        {i.name}
                      </Text>
                      <Group gap={6} mt={2}>
                        <Text fz="sm" c="dimmed">
                          {formatTL(line?.effectiveUnitPrice ?? i.price)} / {UNITS[i.unit].label}
                        </Text>
                        {line?.bulkApplied && (
                          <Badge size="xs" color="lime" c="forest.9">
                            Toplu fiyat
                          </Badge>
                        )}
                      </Group>
                      {line?.approxNote && (
                        <Text fz="xs" c="dimmed" lineClamp={1}>
                          {line.approxNote}
                        </Text>
                      )}
                      <Group gap={4} mt={8} wrap="nowrap" className="km-mini-stepper">
                        <ActionIcon size={30} radius="xl" variant="subtle" color="forest" onClick={() => increment(i.productId, -1)} aria-label={`${i.name} azalt`}>
                          {i.quantity <= UNITS[i.unit].min ? <IconTrash size={15} /> : <IconMinus size={15} />}
                        </ActionIcon>
                        <Text fw={800} miw={60} ta="center" fz="sm">
                          {i.quantity.toLocaleString('tr-TR')} {UNITS[i.unit].label}
                        </Text>
                        <ActionIcon size={30} radius="xl" color="forest" onClick={() => increment(i.productId, 1)} aria-label={`${i.name} arttır`}>
                          <IconPlus size={15} />
                        </ActionIcon>
                      </Group>
                    </Box>
                    <Stack align="flex-end" gap={6}>
                      <Text fw={900} fz="md">
                        {formatTL(line?.lineTotal ?? i.price * i.quantity)}
                      </Text>
                      <ActionIcon variant="subtle" color="gray" onClick={() => remove(i.productId)} aria-label={`${i.name} kaldır`}>
                        <IconTrash size={17} />
                      </ActionIcon>
                    </Stack>
                  </Group>
                )
              })}
            </div>
            <Group justify="space-between">
              <Button variant="subtle" color="gray" size="xs" onClick={clear} leftSection={<IconTrash size={14} />}>
                Sepeti boşalt
              </Button>
              <LinkButton href="/urunler" variant="subtle" size="xs">
                + Alışverişe devam et
              </LinkButton>
            </Group>
            {banner && <BannerSlide b={banner} compact />}
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <OrderSummary quote={quote}>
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
            <Checkbox checked={forceCar} onChange={(e) => setForceCar(e.currentTarget.checked)} label="Büyük/hacimli sipariş — araçla gönderilsin" color="forest" size="sm" />
            <LinkButton href="/odeme" size="lg" fullWidth rightSection={<IconArrowRight size={18} />} disabled={quote.belowMinimum} color="forest" className="km-cta">
              Siparişi tamamla
            </LinkButton>
            <Text fz="xs" c="dimmed" ta="center">
              💵 Kapıda nakit · 💳 Kapıda kredi kartı
            </Text>
          </OrderSummary>
        </Grid.Col>
      </Grid>

      {/* Mobil: toplam + devam düğmesi altta sabit */}
      <div className="km-sticky-cta">
        <div style={{ flexShrink: 0 }}>
          <Text fz={12} c="dimmed" lh={1.1}>
            Toplam
          </Text>
          <Text fw={900} fz={19} lh={1.2}>
            {formatTL(quote.total)}
          </Text>
        </div>
        <LinkButton href="/odeme" size="md" style={{ flex: 1 }} rightSection={<IconArrowRight size={18} />} disabled={quote.belowMinimum} className="km-cta">
          {quote.belowMinimum ? `Min. ${formatTL(quote.minOrderAmount)}` : 'Siparişi tamamla'}
        </LinkButton>
      </div>
      <div className="km-sticky-space" aria-hidden />
    </>
  )
}
