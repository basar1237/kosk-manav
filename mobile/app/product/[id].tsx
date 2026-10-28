import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MONTHS } from '@shared/constants';

import { fetchProduct } from '@/api/catalog';
import type { Category, Product } from '@/api/types';
import { EmojiTile } from '@/components/EmojiTile';
import { FavoriteButton } from '@/components/FavoriteButton';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { useCart } from '@/store/cart';
import { useCatalog } from '@/store/catalog';
import { colors, font, radius, spacing } from '@/theme';
import { formatNumber, formatTL, unitLabel } from '@/utils/format';
import { discountPercent, hasDiscount, isSeasonalNow, productImage } from '@/utils/product';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const cached = useCatalog((s) => s.products.find((p) => String(p.id) === id));
  const categories = useCatalog((s) => s.categories);
  const [product, setProduct] = useState<Product | null>(cached ?? null);
  const [loading, setLoading] = useState(!cached);
  const inCart = useCart((s) => s.items.find((i) => String(i.productId) === id));
  const { add, increment, decrement } = useCart();

  useEffect(() => {
    if (cached || !id) return;
    fetchProduct(id)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id, cached]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.leaf} />;
  if (!product) return <EmptyState emoji="🥀" title="Ürün bulunamadı" text="Bu ürün artık satışta olmayabilir." />;

  const category =
    typeof product.category === 'object' ? (product.category as Category) : categories.find((c) => String(c.id) === String(product.category));
  const tiers = [...(product.bulkTiers ?? [])].filter((t) => t.unitPrice < product.price).sort((a, b) => a.minQty - b.minQty);
  const unit = unitLabel(product.unit);
  const outOfStock = product.inStock === false;
  const seasonText = product.isSeasonal && product.seasonMonths?.length
    ? product.seasonMonths.map((m) => MONTHS[Number(m) - 1]).filter(Boolean).join(', ')
    : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }}>
        <EmojiTile imageUrl={productImage(product, 'original')} emoji={product.emoji} seed={product.name} emojiSize={140} rounded={0} />

        <View style={styles.body}>
          <View style={styles.badges}>
            {category ? <Badge label={`${category.emoji ?? ''} ${category.name}`.trim()} /> : null}
            {hasDiscount(product) ? <Badge label={`%${discountPercent(product)} indirim`} tone="tomato" /> : null}
            {isSeasonalNow(product) ? <Badge label="Mevsiminde" tone="sun" icon="sunny-outline" /> : null}
            {product.badge ? <Badge label={product.badge} tone="forest" /> : null}
          </View>

          <Text style={font.h1}>{product.name}</Text>
          {product.origin ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="location-outline" size={14} color={colors.muted} />
              <Text style={font.small}>Menşei: {product.origin}</Text>
            </View>
          ) : null}

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatTL(product.price)}</Text>
            <Text style={styles.unit}> / {unit}</Text>
            {hasDiscount(product) ? <Text style={styles.oldPrice}>{formatTL(product.compareAtPrice!)}</Text> : null}
          </View>

          {product.description ? <Text style={[font.body, { lineHeight: 22, color: colors.muted }]}>{product.description}</Text> : null}

          {seasonText ? (
            <View style={styles.info}>
              <Ionicons name="calendar-outline" size={18} color={colors.forest} />
              <Text style={{ flex: 1, color: colors.forest, fontSize: 13 }}>Mevsim ayları: {seasonText}</Text>
            </View>
          ) : null}

          {tiers.length ? (
            <Card style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="pricetags" size={18} color={colors.leaf} />
                <Text style={font.h3}>Toplu alım fiyatları</Text>
              </View>
              <View style={styles.tierHead}>
                <Text style={styles.tierHeadText}>Miktar</Text>
                <Text style={styles.tierHeadText}>Birim fiyat</Text>
              </View>
              <View style={styles.tierRow}>
                <Text style={font.body}>Standart fiyat</Text>
                <Text style={[font.body, { fontWeight: '700' }]}>{formatTL(product.price)}</Text>
              </View>
              {tiers.map((t) => (
                <View key={`${t.minQty}`} style={styles.tierRow}>
                  <Text style={font.body}>
                    {formatNumber(t.minQty)} {unit} ve üzeri
                  </Text>
                  <Text style={[font.body, { fontWeight: '800', color: colors.leaf }]}>{formatTL(t.unitPrice)}</Text>
                </View>
              ))}
              <Text style={font.tiny}>Toplu fiyat, sepette miktara ulaşınca otomatik uygulanır.</Text>
            </Card>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <FavoriteButton productId={product.id} variant="detail" />
        {inCart ? (
          <>
            <View style={{ flex: 1 }}>
              <QuantityStepper
                quantity={inCart.quantity}
                unit={inCart.unit}
                onIncrement={() => increment(product.id)}
                onDecrement={() => decrement(product.id)}
              />
            </View>
            <Button title="Sepete Git" icon="basket-outline" variant="accent" onPress={() => router.navigate('/cart')} style={{ flex: 1 }} />
          </>
        ) : (
          <Button
            title={outOfStock ? 'Stokta yok' : 'Sepete Ekle'}
            icon="add"
            size="lg"
            disabled={outOfStock}
            onPress={() => add(product)}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  price: { fontSize: 30, fontWeight: '900', color: colors.ink },
  unit: { fontSize: 16, color: colors.muted },
  oldPrice: { fontSize: 16, color: colors.muted, textDecorationLine: 'line-through', marginLeft: spacing.md },
  info: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.mint, padding: spacing.md, borderRadius: radius.md },
  tierHead: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 6 },
  tierHeadText: { fontSize: 12, color: colors.muted, fontWeight: '700' },
  tierRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
