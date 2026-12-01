'use client'

import { Alert, Badge, Divider, Group, Paper, Progress, Stack, Text } from '@mantine/core'
import { IconMotorbike, IconTruck } from '@tabler/icons-react'
import type { ReactNode } from 'react'

import { DELIVERY_VEHICLES, WEIGHED_TOLERANCE_PERCENT } from '@/shared/constants'
import { formatTL, isWeighedLine, type Quote } from '@/shared/pricing'

// Sepet ve ödeme sayfasında ortak tutar özeti
export function OrderSummary({ quote, children, freeThreshold }: { quote: Quote; children?: ReactNode; freeThreshold?: number }) {
  const VehicleIcon = quote.vehicle === 'car' ? IconTruck : IconMotorbike
  // Eşik araç/motor'a göre değiştiği için sunucunun verdiği "kalan tutar"dan hesaplanır
  const paid = quote.subtotal - quote.discount
  const progress = Math.min(100, (paid / (paid + quote.amountToFreeDelivery || 1)) * 100)
  void freeThreshold
  const hasWeighed = quote.lines.some(isWeighedLine)
  return (
    <Paper p="lg" withBorder className="km-panel" style={{ position: 'sticky', top: 176 }}>
      <Stack gap="sm">
        <Text fw={900} fz="lg" c="forest.8">
          Sipariş Özeti
        </Text>
        <Group justify="space-between">
          <Text c="dimmed">Ara toplam</Text>
          <Text fw={700}>{formatTL(quote.subtotal)}</Text>
        </Group>
        {quote.discount > 0 && (
          <Group justify="space-between">
            <Text c="green.8" fz="sm">
              {quote.discountLabel}
            </Text>
            <Text fw={700} c="green.8">
              -{formatTL(quote.discount)}
            </Text>
          </Group>
        )}
        <Group justify="space-between">
          <Group gap={6}>
            <Text c="dimmed">Teslimat</Text>
            <Badge leftSection={<VehicleIcon size={14} />} color={quote.vehicle === 'car' ? 'blue' : 'lime'} c={quote.vehicle === 'car' ? undefined : 'forest.9'} variant="light">
              {DELIVERY_VEHICLES[quote.vehicle]}
            </Badge>
          </Group>
          <Text fw={700} c={quote.deliveryFee === 0 ? 'green.8' : undefined}>
            {quote.deliveryFee === 0 ? 'Ücretsiz' : formatTL(quote.deliveryFee)}
          </Text>
        </Group>
        <Text fz="xs" c="dimmed">
          Toplam ağırlık ~{quote.totalWeightKg.toLocaleString('tr-TR')} kg
        </Text>
        {quote.amountToFreeDelivery > 0 && (
          <div>
            <Text fz="xs" c="forest.7" fw={700} mb={4}>
              Ücretsiz teslimat için {formatTL(quote.amountToFreeDelivery)} daha ekle 🛵
            </Text>
            <Progress value={progress} color="lime" radius="xl" size="sm" />
          </div>
        )}
        <Divider />
        <Group justify="space-between">
          <Text fw={900} fz="xl">
            {hasWeighed ? 'Tahmini toplam' : 'Toplam'}
          </Text>
          <Text fw={900} fz="xl" c="forest.8">
            {formatTL(quote.total)}
          </Text>
        </Group>
        {hasWeighed && (
          <Text fz="xs" c="dimmed" mt={-6}>
            Tartılı ürünlerde tutar kapıda ±%{WEIGHED_TOLERANCE_PERCENT} değişebilir
          </Text>
        )}
        {quote.belowMinimum && (
          <Alert color="orange" variant="light" p="xs">
            Minimum sipariş tutarı {formatTL(quote.minOrderAmount)}. {formatTL(quote.minOrderAmount - quote.subtotal)} daha ekleyin.
          </Alert>
        )}
        {children}
      </Stack>
    </Paper>
  )
}
