'use client'

import { ActionIcon, Badge, Button, Group, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconMinus, IconPlus, IconShoppingBagPlus } from '@tabler/icons-react'
import Link from 'next/link'

import type { ProductCardData } from '@/lib/data'
import { trackEvent } from '@/lib/track'
import { useHydrated } from '@/lib/useHydrated'
import { UNITS } from '@/shared/constants'
import { effectiveUnitPrice, formatTL, round2 } from '@/shared/pricing'
import { useCart, type CartItem } from '@/store/cart'

import { FavoriteButton } from './FavoriteButton'
import { ProductImage } from './ProductImage'

export const cartItemFrom = (p: ProductCardData) => ({
  productId: p.id,
  slug: p.slug,
  name: p.name,
  unit: p.unit,
  price: p.price,
  emoji: p.emoji,
  image: p.image,
  weightPerUnitKg: p.weightPerUnitKg,
  bulkTiers: p.bulkTiers,
})

function useCartLine(product: ProductCardData) {
  const mounted = useHydrated()
  const line = useCart((s) => s.items.find((i) => i.productId === product.id))
  const add = useCart((s) => s.add)
  const increment = useCart((s) => s.increment)
  const addOne = () => {
    add(cartItemFrom(product))
    trackEvent('add_to_cart', { value: product.price, items: [{ item_id: product.id, item_name: product.name }] })
    notifications.show({ message: `${product.name} sepette`, color: 'forest', autoClose: 1200 })
  }
  return { line: mounted ? line : undefined, addOne, increment }
}

// Sepetteki miktarın tutarı (toplu fiyat kademesi dahil) → "1,5 kg • ₺29,85"
function lineSummary(line: CartItem) {
  const { price, bulkApplied } = effectiveUnitPrice({ unitPrice: line.price, quantity: line.quantity, bulkTiers: line.bulkTiers })
  const qty = `${line.quantity.toLocaleString('tr-TR')} ${UNITS[line.unit].label}`
  return { qty, total: formatTL(round2(price * line.quantity)), bulkApplied }
}

/** Ürün detay sayfası için büyük miktar kontrolü */
export function QtyControl({ product, size = 'md', compact = false }: { product: ProductCardData; size?: 'sm' | 'md' | 'lg'; compact?: boolean }) {
  const { line, addOne, increment } = useCartLine(product)
  const unit = UNITS[product.unit]
  if (!product.inStock) {
    return (
      <Button fullWidth size={size} variant="light" color="gray" disabled>
        Stokta yok
      </Button>
    )
  }
  if (!line) {
    return (
      <Button fullWidth size={size} color="forest" leftSection={<IconShoppingBagPlus size={18} />} onClick={addOne}>
        Sepete Ekle
      </Button>
    )
  }
  const summary = lineSummary(line)
  return (
    <div>
      <Group justify="space-between" wrap="nowrap" bg="forest.0" p={4} style={{ borderRadius: 999 }}>
        <ActionIcon radius="xl" size="lg" variant="white" color="forest" onClick={() => increment(product.id, -1)} aria-label="Azalt">
          <IconMinus size={16} />
        </ActionIcon>
        <Text fw={800} c="forest.8" fz={size === 'lg' ? 'lg' : 'sm'}>
          {line.quantity.toLocaleString('tr-TR')} {unit.label}
        </Text>
        <ActionIcon radius="xl" size="lg" color="forest" onClick={() => increment(product.id, 1)} aria-label="Arttır">
          <IconPlus size={16} />
        </ActionIcon>
      </Group>
      {!compact && (
        <Text ta="center" fz="sm" mt={6} c="dimmed" aria-live="polite">
          Sepette:{' '}
          <Text span fw={800} c="forest.8">
            {summary.total}
          </Text>
          {summary.bulkApplied && ' (toplu fiyat)'}
        </Text>
      )}
    </div>
  )
}

/** Kart üstünde yüzen ekle / adet kontrolü (Getir tarzı) */
function FloatingAdd({ product }: { product: ProductCardData }) {
  const { line, addOne, increment } = useCartLine(product)
  if (!product.inStock) return null
  if (!line) {
    return (
      <ActionIcon size={38} radius="md" color="forest" className="km-fab" onClick={addOne} aria-label={`${product.name} sepete ekle`}>
        <IconPlus size={22} stroke={2.6} />
      </ActionIcon>
    )
  }
  return (
    <Group gap={0} wrap="nowrap" className="km-fab km-stepper">
      <ActionIcon size={34} radius="xl" variant="transparent" c="white" onClick={() => increment(product.id, -1)} aria-label="Azalt">
        <IconMinus size={16} stroke={2.6} />
      </ActionIcon>
      <Text fw={800} fz={13} c="white" px={2} style={{ whiteSpace: 'nowrap' }}>
        {line.quantity.toLocaleString('tr-TR')} {UNITS[product.unit].label}
      </Text>
      <ActionIcon size={34} radius="xl" variant="transparent" c="white" onClick={() => increment(product.id, 1)} aria-label="Arttır">
        <IconPlus size={16} stroke={2.6} />
      </ActionIcon>
    </Group>
  )
}

/** Kart altı: sepette yoksa birim bilgisi, varsa eklenen miktar ve tutarı */
function CardUnitLine({ product }: { product: ProductCardData }) {
  const { line } = useCartLine(product)
  if (!line) {
    return (
      <Text fz={12} c="dimmed">
        {product.approxNote ?? `1 ${UNITS[product.unit].label}`}
        {product.bulkTiers.length > 0 && ' • toplu fiyat'}
      </Text>
    )
  }
  const summary = lineSummary(line)
  return (
    <Text fz={12} fw={700} c="forest.8" aria-live="polite">
      Sepette: {summary.qty} • {summary.total}
    </Text>
  )
}

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const discount = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0
  return (
    <div className="km-pcard" data-discount={discount > 0 || undefined}>
      <div className="km-pcard-img" style={{ ['--tile' as string]: product.categoryColor ?? '#edfaf0' }}>
        <Link href={`/urun/${product.slug}`} aria-label={product.name} tabIndex={-1}>
          <ProductImage src={product.image} alt={product.name} emoji={product.emoji ?? '🥬'} emojiClassName="km-pcard-emoji" loading={priority ? 'eager' : 'lazy'} />
        </Link>
        {discount > 0 && (
          <Badge className="km-pcard-badge" color="tomato" radius="sm" size="sm">
            %{discount} indirim
          </Badge>
        )}
        {!product.inStock && <div className="km-pcard-out">Tükendi</div>}
        <FavoriteButton productId={product.id} name={product.name} />
        <FloatingAdd product={product} />
      </div>
      <Link href={`/urun/${product.slug}`} className="km-pcard-body">
        <Group gap={6} align="baseline" wrap="nowrap">
          <span className="km-price">{formatTL(product.price)}</span>
          {product.compareAtPrice && (
            <Text fz={12} c="dimmed" td="line-through">
              {formatTL(product.compareAtPrice)}
            </Text>
          )}
        </Group>
        <Text fw={600} fz={14} lineClamp={2} c="dark.8" lh={1.3}>
          {product.name}
        </Text>
        <CardUnitLine product={product} />
      </Link>
    </div>
  )
}
