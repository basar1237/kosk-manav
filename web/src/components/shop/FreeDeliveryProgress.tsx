'use client'

import { Group, Progress, Text } from '@mantine/core'
import { IconCircleCheckFilled, IconMotorbike, IconTruck } from '@tabler/icons-react'
import { useMemo } from 'react'

import { computeQuote, formatTL, type PricingSettings, type Quote } from '@/shared/pricing'
import { toPricingLines, useCart } from '@/store/cart'

/**
 * Sepet tutarının tarayıcıda, sunucuya gitmeden hesabı (yönetim panelindeki fiyat ayarlarıyla).
 * Kupon / kişisel indirim içermez; sepet ve ödeme sayfaları sunucu doğrulamalı useQuote kullanır.
 */
export function useLocalQuote(pricing: PricingSettings) {
  const items = useCart((s) => s.items)
  const forceCar = useCart((s) => s.forceCar)
  return useMemo(() => computeQuote(toPricingLines(items), pricing, { forceCar }), [items, pricing, forceCar])
}

/** "Ücretsiz teslimata ₺X kaldı" çubuğu (eşiğe ulaşınca onay satırı) */
export function FreeDeliveryProgress({ quote, compact = false }: { quote: Quote; compact?: boolean }) {
  const paid = quote.subtotal - quote.discount
  const pct = quote.amountToFreeDelivery > 0 ? Math.min(100, (paid / (paid + quote.amountToFreeDelivery)) * 100) : 100
  const Icon = quote.vehicle === 'car' ? IconTruck : IconMotorbike
  if (quote.amountToFreeDelivery <= 0) {
    return (
      <Group gap={6} wrap="nowrap" className="km-free-ok">
        <IconCircleCheckFilled size={compact ? 16 : 18} />
        <Text fz={compact ? 12 : 13} fw={700}>
          Teslimat ücretsiz
        </Text>
      </Group>
    )
  }
  return (
    <div>
      <Group gap={6} wrap="nowrap" mb={6}>
        <Icon size={compact ? 16 : 18} color="var(--km-green-deep)" style={{ flexShrink: 0 }} />
        <Text fz={compact ? 12 : 13} fw={600} c="dark.6" lh={1.25}>
          Ücretsiz teslimata{' '}
          <Text span fw={800} c="forest.8">
            {formatTL(quote.amountToFreeDelivery)}
          </Text>{' '}
          kaldı
        </Text>
      </Group>
      <Progress value={pct} color="forest" radius="xl" size={compact ? 6 : 8} transitionDuration={300} aria-label="Ücretsiz teslimat ilerlemesi" />
    </div>
  )
}
