// Sepet / ödeme tutar özeti: ara toplam, indirim, teslimat, araç, ücretsiz teslimat ilerlemesi
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { WEIGHED_TOLERANCE_PERCENT } from '@shared/constants';
import { isWeighedLine, type Quote } from '@shared/pricing';

import { colors, font, radius, spacing } from '@/theme';
import { formatNumber, formatTL } from '@/utils/format';

import { VehicleBadge } from './VehicleBadge';
import { Card, Row } from './ui';

export function FreeDeliveryProgress({ quote }: { quote: Quote }) {
  const remaining = quote.amountToFreeDelivery;
  const reached = quote.deliveryFee === 0;
  const afterDiscount = quote.subtotal - quote.discount;
  const target = afterDiscount + remaining;
  const pct = reached ? 1 : target > 0 ? Math.min(1, afterDiscount / target) : 0;
  return (
    <View style={styles.progressBox}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name={reached ? 'gift' : 'bicycle'} size={18} color={colors.forest} />
        <Text style={styles.progressText}>
          {reached ? 'Teslimat ücretsiz! 🎉' : `Ücretsiz teslimata ${formatTL(remaining)} kaldı`}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(pct * 100)}%` }]} />
      </View>
    </View>
  );
}

export function QuoteSummary({ quote, loading }: { quote: Quote; loading?: boolean }) {
  // Tartılı ürün varsa tutar kapıda kesinleşir
  const weighed = quote.lines.some(isWeighedLine);
  return (
    <Card style={{ gap: 2 }}>
      <View style={styles.header}>
        <Text style={font.h3}>Sipariş Özeti</Text>
        {loading ? <ActivityIndicator size="small" color={colors.leaf} /> : <VehicleBadge vehicle={quote.vehicle} />}
      </View>
      <Row label="Ara toplam" value={formatTL(quote.subtotal)} />
      {quote.discount > 0 ? <Row label={quote.discountLabel || 'İndirim'} value={`-${formatTL(quote.discount)}`} valueColor={colors.tomato} /> : null}
      <Row
        label={`Teslimat (${formatNumber(quote.totalWeightKg)} kg)`}
        value={quote.deliveryFee === 0 ? 'Ücretsiz' : formatTL(quote.deliveryFee)}
        valueColor={quote.deliveryFee === 0 ? colors.leaf : undefined}
      />
      <View style={styles.divider} />
      <Row label={weighed ? 'Tahmini toplam' : 'Toplam'} value={formatTL(quote.total)} bold />
      {weighed ? (
        <View style={styles.weighed}>
          <Ionicons name="scale-outline" size={16} color={colors.sunText} />
          <Text style={{ flex: 1, fontSize: 12, color: colors.sunText, fontWeight: '600' }}>
            Tartılı ürünlerde tutar kapıda gerçek gramaja göre ±%{WEIGHED_TOLERANCE_PERCENT} değişebilir. Kesin tutarı kurye söyler.
          </Text>
        </View>
      ) : null}
      {quote.vehicle === 'car' ? (
        <Text style={[font.tiny, { marginTop: 4 }]}>Ağır / toplu siparişler araçla teslim edilir.</Text>
      ) : null}
      {quote.belowMinimum ? (
        <View style={styles.warn}>
          <Ionicons name="alert-circle" size={18} color={colors.warning} />
          <Text style={{ color: colors.warning, flex: 1, fontSize: 13, fontWeight: '600' }}>
            Minimum sipariş tutarı {formatTL(quote.minOrderAmount)}. {formatTL(quote.minOrderAmount - quote.subtotal)} daha ekleyin.
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  weighed: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.sunSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  warn: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm },
  progressBox: { backgroundColor: colors.mint, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  progressText: { color: colors.forest, fontWeight: '700', fontSize: 13, flex: 1 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.white, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.leaf, borderRadius: 4 },
});
