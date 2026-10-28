// Fotoğraf öncelikli ürün kartı: büyük kare görsel, köşede yuvarlak "+" (sepetteyse −/miktar/+ hapı)
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Product } from '@/api/types';
import { useCart } from '@/store/cart';
import { colors, radius, shadow } from '@/theme';
import { formatNumber, formatTL, unitLabel, unitStep } from '@/utils/format';
import { discountPercent, hasDiscount, productImage } from '@/utils/product';

import { EmojiTile } from './EmojiTile';

export function ProductCard({ product, width }: { product: Product; width?: number }) {
  const inCart = useCart((s) => s.items.find((i) => String(i.productId) === String(product.id)));
  const add = useCart((s) => s.add);
  const increment = useCart((s) => s.increment);
  const decrement = useCart((s) => s.decrement);
  const outOfStock = product.inStock === false;
  const sale = hasDiscount(product);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(product.id) } })}
      style={({ pressed }) => [width ? { width } : { flex: 1 }, pressed && { opacity: 0.92 }]}>
      <View>
        <EmojiTile imageUrl={productImage(product)} emoji={product.emoji} seed={product.name} rounded={radius.lg} />
        {sale ? (
          <View style={styles.saleTag}>
            <Text style={styles.saleText}>-%{discountPercent(product)}</Text>
          </View>
        ) : null}
        {outOfStock ? (
          <View style={styles.soldOut}>
            <Text style={styles.soldOutText}>Tükendi</Text>
          </View>
        ) : inCart ? (
          <View style={styles.pill}>
            <Pressable onPress={() => decrement(product.id)} hitSlop={6} style={styles.pillBtn} accessibilityLabel="Azalt">
              <Ionicons name={inCart.quantity <= unitStep(inCart.unit).min ? 'trash-outline' : 'remove'} size={16} color={colors.forest} />
            </Pressable>
            <Text style={styles.pillQty} numberOfLines={1}>
              {formatNumber(inCart.quantity)} {unitLabel(inCart.unit)}
            </Text>
            <Pressable onPress={() => increment(product.id)} hitSlop={6} style={styles.pillBtn} accessibilityLabel="Artır">
              <Ionicons name="add" size={18} color={colors.forest} />
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => add(product)} hitSlop={6} style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.92 }] }]} accessibilityLabel="Sepete ekle">
            <Ionicons name="add" size={24} color={colors.white} />
          </Pressable>
        )}
      </View>
      <View style={styles.priceRow}>
        <Text style={[styles.price, sale && { color: colors.danger }]}>{formatTL(product.price)}</Text>
        <Text style={styles.unit}>/{unitLabel(product.unit)}</Text>
      </View>
      {sale ? <Text style={styles.oldPrice}>{formatTL(product.compareAtPrice!)}</Text> : null}
      <Text style={styles.name} numberOfLines={2}>
        {product.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  saleTag: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.danger, borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 2 },
  saleText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  soldOut: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.65)', alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg },
  soldOutText: { fontWeight: '800', color: colors.muted },
  fab: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.leaf,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowOpacity: 0.18,
  },
  pill: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadow,
    shadowOpacity: 0.15,
  },
  pillBtn: { width: 38, height: '100%', alignItems: 'center', justifyContent: 'center' },
  pillQty: { flex: 1, textAlign: 'center', fontWeight: '800', fontSize: 13, color: colors.ink },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8 },
  price: { fontSize: 17, fontWeight: '900', color: colors.ink },
  unit: { fontSize: 12, color: colors.muted, marginLeft: 2 },
  oldPrice: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  name: { marginTop: 2, fontSize: 13, color: colors.muted, fontWeight: '600' },
});
