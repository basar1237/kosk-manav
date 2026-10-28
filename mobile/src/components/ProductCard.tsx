// Getir düzeni ürün kartı: beyaz kart + yumuşak gölge, fotoğrafın SAĞ ÜSTÜNDE "+" (sepetteyse dikey +/miktar/−),
// sol üstte favori kalbi, sol altta indirim rozeti.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Product } from '@/api/types';
import { useCart } from '@/store/cart';
import { colors, radius, shadow, softShadow } from '@/theme';
import { formatNumber, formatTL, unitLabel, unitStep } from '@/utils/format';
import { discountPercent, hasDiscount, isSeasonalNow, productImage } from '@/utils/product';

import { EmojiTile } from './EmojiTile';
import { FavoriteButton } from './FavoriteButton';

export function ProductCard({ product, width }: { product: Product; width?: number }) {
  const inCart = useCart((s) => s.items.find((i) => String(i.productId) === String(product.id)));
  const add = useCart((s) => s.add);
  const increment = useCart((s) => s.increment);
  const decrement = useCart((s) => s.decrement);
  const outOfStock = product.inStock === false;
  const sale = hasDiscount(product);
  const seasonal = isSeasonalNow(product);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(product.id) } })}
      style={({ pressed }) => [styles.card, width ? { width } : { flex: 1 }, pressed && { transform: [{ scale: 0.985 }] }]}>
      <View>
        <EmojiTile imageUrl={productImage(product)} emoji={product.emoji} seed={product.name} rounded={16} />
        {sale ? (
          <View style={styles.saleTag}>
            <Text style={styles.saleText}>%{discountPercent(product)} indirim</Text>
          </View>
        ) : seasonal ? (
          <View style={[styles.saleTag, { backgroundColor: colors.sun }]}>
            <Text style={[styles.saleText, { color: colors.sunText }]}>Mevsiminde</Text>
          </View>
        ) : null}
        {outOfStock ? (
          <View style={styles.soldOut}>
            <Text style={styles.soldOutText}>Tükendi</Text>
          </View>
        ) : inCart ? (
          <View style={styles.stepper}>
            <Pressable onPress={() => increment(product.id)} hitSlop={4} style={styles.stepBtn} accessibilityLabel="Artır">
              <Ionicons name="add" size={20} color={colors.forest} />
            </Pressable>
            <View style={styles.stepQty}>
              <Text style={styles.stepQtyText} numberOfLines={1} adjustsFontSizeToFit>
                {formatNumber(inCart.quantity)}
              </Text>
              <Text style={styles.stepUnit}>{unitLabel(inCart.unit)}</Text>
            </View>
            <Pressable onPress={() => decrement(product.id)} hitSlop={4} style={styles.stepBtn} accessibilityLabel="Azalt">
              <Ionicons name={inCart.quantity <= unitStep(inCart.unit).min ? 'trash-outline' : 'remove'} size={17} color={colors.forest} />
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => add(product)} hitSlop={6} style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.9 }] }]} accessibilityLabel="Sepete ekle">
            <Ionicons name="add" size={24} color={colors.forest} />
          </Pressable>
        )}
        <FavoriteButton productId={product.id} />
      </View>
      <View style={styles.info}>
        <View style={styles.priceRow}>
          <Text style={[styles.price, sale && { color: colors.tomato }]}>{formatTL(product.price)}</Text>
          {sale ? <Text style={styles.oldPrice}>{formatTL(product.compareAtPrice!)}</Text> : null}
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.unit}>{unitLabel(product.unit)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 8, ...softShadow },
  saleTag: { position: 'absolute', left: 8, bottom: 8, backgroundColor: colors.tomato, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  saleText: { color: colors.white, fontSize: 10.5, fontWeight: '900' },
  soldOut: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.65)', alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  soldOutText: { fontWeight: '800', color: colors.muted },
  fab: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowOpacity: 0.14,
  },
  stepper: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 36,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    overflow: 'hidden',
    ...shadow,
    shadowOpacity: 0.16,
  },
  stepBtn: { width: 36, height: 34, alignItems: 'center', justifyContent: 'center' },
  stepQty: { width: 36, paddingVertical: 4, backgroundColor: colors.forest, alignItems: 'center' },
  stepQtyText: { color: colors.white, fontWeight: '900', fontSize: 13 },
  stepUnit: { color: colors.white, fontSize: 9, fontWeight: '700' },
  info: { paddingHorizontal: 4, paddingTop: 8, paddingBottom: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 },
  price: { fontSize: 16, fontWeight: '900', color: colors.forestDark },
  oldPrice: { fontSize: 11.5, color: colors.muted, textDecorationLine: 'line-through' },
  name: { marginTop: 2, fontSize: 13, color: colors.ink, fontWeight: '700', minHeight: 34 },
  unit: { fontSize: 11.5, color: colors.muted, marginTop: 1 },
});
