import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { EmojiTile } from '@/components/EmojiTile';
import { QuantityStepper } from '@/components/QuantityStepper';
import { FreeDeliveryProgress, QuoteSummary } from '@/components/QuoteSummary';
import { Badge, Button, Card, EmptyState, ErrorBanner } from '@/components/ui';
import { useQuote } from '@/hooks/useQuote';
import { useCart } from '@/store/cart';
import { useCatalog } from '@/store/catalog';
import { colors, font, radius, spacing } from '@/theme';
import { formatTL, unitLabel } from '@/utils/format';
import { normalizeCouponCode } from '@shared/coupon';
import { openSearch } from '@/utils/links';

export default function CartScreen() {
  const { items, couponCode, forceCar, increment, decrement, remove, setCoupon, setForceCar, clear } = useCart();
  const acceptingOrders = useCatalog((s) => s.settings?.acceptingOrders !== false);
  const { data, quote, loading, error } = useQuote();
  const [couponInput, setCouponInput] = useState(couponCode);

  if (!items.length) {
    return (
      <EmptyState emoji="🧺" title="Sepetiniz boş" text="Taze meyve ve sebzeler sizi bekliyor.">
        <Button title="Alışverişe Başla" icon="leaf-outline" onPress={() => openSearch()} style={{ marginTop: spacing.md }} />
      </EmptyState>
    );
  }

  // Sunucunun hesapladığı satır (toplu fiyat uygulandı mı?)
  const lineOf = (productId: string | number) => quote?.lines.find((l) => String(l.productId) === String(productId));
  const canCheckout = Boolean(quote && !quote.belowMinimum && !data?.errors.length && acceptingOrders);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        {quote ? <FreeDeliveryProgress quote={quote} /> : null}
        {error ? <ErrorBanner message={error} /> : null}
        {data?.errors.map((e) => <ErrorBanner key={e} message={e} />)}

        <Card style={{ gap: spacing.lg }}>
          {items.map((item) => {
            const line = lineOf(item.productId);
            return (
              <View key={String(item.productId)} style={styles.item}>
                <EmojiTile imageUrl={item.imageUrl} emoji={item.emoji} seed={item.name} size={64} emojiSize={34} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={[font.h3, { flex: 1 }]} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Pressable onPress={() => remove(item.productId)} hitSlop={10}>
                      <Ionicons name="close" size={18} color={colors.muted} />
                    </Pressable>
                  </View>
                  <Text style={font.small}>
                    {formatTL(line?.effectiveUnitPrice ?? item.price)} / {unitLabel(item.unit)}
                  </Text>
                  {line?.bulkApplied ? <Badge label="Toplu fiyat uygulandı" icon="pricetags-outline" /> : null}
                  <View style={styles.itemBottom}>
                    <View style={{ width: 132 }}>
                      <QuantityStepper
                        size="sm"
                        light
                        quantity={item.quantity}
                        unit={item.unit}
                        onIncrement={() => increment(item.productId)}
                        onDecrement={() => decrement(item.productId)}
                      />
                    </View>
                    <Text style={styles.lineTotal}>{formatTL(line?.lineTotal ?? item.price * item.quantity)}</Text>
                  </View>
                </View>
              </View>
            );
          })}
          <Pressable onPress={clear} style={{ alignSelf: 'flex-start' }} hitSlop={8}>
            <Text style={{ color: colors.danger, fontWeight: '600', fontSize: 13 }}>Sepeti temizle</Text>
          </Pressable>
        </Card>

        {/* Kupon */}
        <Card style={{ gap: spacing.sm }}>
          <Text style={font.h3}>Kupon kodu</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TextInput
              value={couponInput}
              onChangeText={setCouponInput}
              placeholder="Örn. HOSGELDIN"
              autoCapitalize="characters"
              placeholderTextColor={colors.placeholder}
              style={styles.coupon}
            />
            {couponCode ? (
              <Button title="Kaldır" variant="outline" onPress={() => { setCoupon(''); setCouponInput(''); }} />
            ) : (
              <Button title="Uygula" onPress={() => setCoupon(normalizeCouponCode(couponInput))} disabled={!couponInput.trim()} />
            )}
          </View>
          {couponCode && data?.couponError ? <Text style={{ color: colors.danger, fontSize: 12 }}>{data.couponError}</Text> : null}
          {couponCode && data?.couponApplied ? <Text style={{ color: colors.leaf, fontSize: 12, fontWeight: '700' }}>Kupon uygulandı ✓</Text> : null}
          {couponCode && data && !data.couponError && !data.couponApplied ? (
            <Text style={font.tiny}>Kampanyalar birleşmez; size en avantajlı indirim uygulanır.</Text>
          ) : null}
        </Card>

        {/* Araçla teslimat tercihi */}
        <Card style={styles.carRow}>
          <Ionicons name="car-outline" size={22} color={colors.forest} />
          <View style={{ flex: 1 }}>
            <Text style={font.h3}>Araçla teslimat istiyorum</Text>
            <Text style={font.tiny}>Kasa / çuval gibi büyük siparişler için. Ağır sepetler otomatik araçla gelir.</Text>
          </View>
          <Switch value={forceCar} onValueChange={setForceCar} trackColor={{ true: colors.leaf, false: colors.border }} thumbColor={colors.white} />
        </Card>

        {quote ? <QuoteSummary quote={quote} loading={loading} /> : null}
      </ScrollView>

      <View style={styles.footer}>
        <View>
          <Text style={font.small}>Toplam</Text>
          <Text style={styles.total}>{quote ? formatTL(quote.total) : '—'}</Text>
        </View>
        <Button
          title={acceptingOrders ? 'Siparişi Tamamla' : 'Sipariş alınmıyor'}
          icon="arrow-forward"
          size="lg"
          disabled={!canCheckout}
          loading={loading && !quote}
          onPress={() => router.push('/checkout')}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: spacing.md },
  itemBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  lineTotal: { fontSize: 16, fontWeight: '800', color: colors.forest },
  coupon: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.ink,
    fontWeight: '700',
  },
  carRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  total: { fontSize: 22, fontWeight: '900', color: colors.forest },
});
