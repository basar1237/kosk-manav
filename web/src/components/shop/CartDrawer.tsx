'use client'

import { ActionIcon, Button, Drawer, Group, ScrollArea, Stack, Text } from '@mantine/core'
import { IconArrowRight, IconMinus, IconPlus, IconShoppingBag, IconTrash } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { useHydrated } from '@/lib/useHydrated'
import { UNITS } from '@/shared/constants'
import { formatTL, type PricingSettings } from '@/shared/pricing'
import { useCart } from '@/store/cart'
import { useCartUi } from '@/store/cartUi'

import { FreeDeliveryProgress, useLocalQuote } from './FreeDeliveryProgress'

/** Sağdan açılan mini sepet: sayfadan ayrılmadan miktar değiştir, ödemeye geç */
export function CartDrawer({ pricing }: { pricing: PricingSettings }) {
  const mounted = useHydrated()
  const { opened, close } = useCartUi()
  const items = useCart((s) => s.items)
  const increment = useCart((s) => s.increment)
  const remove = useCart((s) => s.remove)
  const quote = useLocalQuote(pricing)
  const pathname = usePathname()

  // Sayfa değişince (ör. "Sepete git") çekmece kapansın
  useEffect(() => close(), [pathname, close])

  const lineTotal = (id: string | number) => quote.lines.find((l) => String(l.productId) === String(id))?.lineTotal

  return (
    <Drawer
      opened={mounted && opened}
      onClose={close}
      position="right"
      size={420}
      padding={0}
      zIndex={400}
      title={
        <Group gap={8}>
          <IconShoppingBag size={22} color="var(--km-green-deep)" />
          <Text fw={900} fz="lg">
            Sepetim
          </Text>
          {items.length > 0 && (
            <Text c="dimmed" fz="sm" fw={600}>
              ({items.length} ürün)
            </Text>
          )}
        </Group>
      }
      styles={{ header: { padding: '16px 20px', borderBottom: '1px solid var(--km-border)' }, body: { height: 'calc(100% - 61px)', display: 'flex', flexDirection: 'column' } }}
    >
      {!items.length ? (
        <Stack align="center" justify="center" gap="sm" style={{ flex: 1 }} p="xl" ta="center">
          <div className="km-empty-icon">🧺</div>
          <Text fw={800} fz="lg">
            Sepetin boş
          </Text>
          <Text c="dimmed" fz="sm">
            Bugün tezgâhta neler var, bir göz at.
          </Text>
          <Button component={Link} href="/urunler" mt="xs" onClick={close}>
            Alışverişe başla
          </Button>
        </Stack>
      ) : (
        <>
          <div className="km-drawer-progress">
            <FreeDeliveryProgress quote={quote} />
          </div>
          <ScrollArea style={{ flex: 1 }} type="auto">
            <Stack gap={0} px="md">
              {items.map((i) => (
                <Group key={i.productId} wrap="nowrap" gap="sm" py="sm" className="km-line">
                  <Link href={`/urun/${i.slug}`} className="km-line-img" onClick={close}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image ? <img src={i.image} alt="" /> : <span>{i.emoji ?? '🥬'}</span>}
                  </Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text fw={700} fz="sm" lineClamp={1}>
                      {i.name}
                    </Text>
                    <Text fz="xs" c="dimmed">
                      {formatTL(i.price)} / {UNITS[i.unit].label}
                    </Text>
                    <Group gap={4} mt={6} wrap="nowrap" className="km-mini-stepper">
                      <ActionIcon size={28} radius="xl" variant="subtle" color="forest" onClick={() => increment(i.productId, -1)} aria-label={`${i.name} azalt`}>
                        {i.quantity <= UNITS[i.unit].min ? <IconTrash size={14} /> : <IconMinus size={14} />}
                      </ActionIcon>
                      <Text fw={800} fz="sm" miw={52} ta="center">
                        {i.quantity.toLocaleString('tr-TR')} {UNITS[i.unit].label}
                      </Text>
                      <ActionIcon size={28} radius="xl" color="forest" onClick={() => increment(i.productId, 1)} aria-label={`${i.name} arttır`}>
                        <IconPlus size={14} />
                      </ActionIcon>
                    </Group>
                  </div>
                  <Stack gap={2} align="flex-end">
                    <Text fw={800} fz="sm">
                      {formatTL(lineTotal(i.productId) ?? i.price * i.quantity)}
                    </Text>
                    <ActionIcon size="sm" variant="subtle" color="gray" onClick={() => remove(i.productId)} aria-label={`${i.name} kaldır`}>
                      <IconTrash size={14} />
                    </ActionIcon>
                  </Stack>
                </Group>
              ))}
            </Stack>
          </ScrollArea>
          <div className="km-drawer-foot">
            <Group justify="space-between" mb={4}>
              <Text c="dimmed" fz="sm">
                Ara toplam
              </Text>
              <Text fw={700} fz="sm">
                {formatTL(quote.subtotal)}
              </Text>
            </Group>
            {quote.discount > 0 && (
              <Group justify="space-between" mb={4}>
                <Text c="green.8" fz="sm">
                  {quote.discountLabel}
                </Text>
                <Text fw={700} fz="sm" c="green.8">
                  -{formatTL(quote.discount)}
                </Text>
              </Group>
            )}
            <Group justify="space-between" mb={4}>
              <Text c="dimmed" fz="sm">
                Teslimat
              </Text>
              <Text fw={700} fz="sm" c={quote.deliveryFee === 0 ? 'green.8' : undefined}>
                {quote.deliveryFee === 0 ? 'Ücretsiz' : formatTL(quote.deliveryFee)}
              </Text>
            </Group>
            {quote.belowMinimum && (
              <Text fz="xs" c="orange.8" fw={600} mb={6}>
                Minimum sipariş {formatTL(quote.minOrderAmount)} — {formatTL(quote.minOrderAmount - quote.subtotal)} daha ekle
              </Text>
            )}
            <Group gap="xs" mt="sm" wrap="nowrap">
              <Button component={Link} href="/sepet" variant="default" onClick={close} style={{ flex: '0 0 auto' }}>
                Sepete git
              </Button>
              <Button
                component={Link}
                href="/odeme"
                onClick={close}
                disabled={quote.belowMinimum}
                style={{ flex: 1 }}
                rightSection={
                  <Group gap={4} wrap="nowrap">
                    {formatTL(quote.total)}
                    <IconArrowRight size={16} />
                  </Group>
                }
                justify="space-between"
                className="km-cta"
              >
                Sepeti onayla
              </Button>
            </Group>
            <Text fz={11} c="dimmed" ta="center" mt={8}>
              Ödeme kapıda: nakit veya kart
            </Text>
          </div>
        </>
      )}
    </Drawer>
  )
}
