import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PAYMENT_METHODS, WEIGHED_TOLERANCE_PERCENT, type PaymentMethod } from '@shared/constants';

import { Button, Card } from '@/components/ui';
import { useCatalog } from '@/store/catalog';
import { colors, font, spacing } from '@/theme';
import { formatTL } from '@/utils/format';

export default function OrderSuccessScreen() {
  const insets = useSafeAreaInsets();
  const { orderNumber, trackingCode, total, payment, slot, weighed } = useLocalSearchParams<{
    orderNumber: string;
    trackingCode: string;
    total: string;
    payment: PaymentMethod;
    slot?: string;
    weighed?: string;
  }>();
  const minutes = useCatalog((s) => s.settings?.avgDeliveryMinutes ?? 40);
  const amount = Number(total) || 0;
  const method = PAYMENT_METHODS[payment] ?? PAYMENT_METHODS.cash;

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.lg }]}>
      <View style={styles.circle}>
        <Text style={{ fontSize: 64 }}>🎉</Text>
      </View>
      <Text style={[font.h1, { textAlign: 'center' }]}>Siparişiniz alındı!</Text>
      <Text style={styles.sub}>
        {slot ? `Randevulu teslimat: ${slot}. Taze ürünleriniz seçtiğiniz saatte kapınızda.` : `Taze ürünleriniz hazırlanıyor. Ortalama ${minutes} dakikada kapınızda.`}
      </Text>

      <Card style={{ alignSelf: 'stretch', gap: spacing.sm, backgroundColor: colors.canvas, shadowOpacity: 0, elevation: 0 }}>
        <View style={styles.row}>
          <Text style={font.small}>Sipariş no</Text>
          <Text style={font.h3}>{orderNumber}</Text>
        </View>
        <View style={styles.row}>
          <Text style={font.small}>Takip kodu</Text>
          <Text style={[font.h3, { color: colors.leaf, letterSpacing: 1 }]}>{trackingCode}</Text>
        </View>
        <View style={styles.row}>
          <Text style={font.small}>Ödeme</Text>
          <Text style={font.h3}>{method}</Text>
        </View>
        <View style={styles.row}>
          <Text style={font.small}>{weighed ? 'Tahmini tutar' : 'Kapıda ödenecek'}</Text>
          <Text style={[font.h2, { color: colors.forest }]}>{formatTL(amount)}</Text>
        </View>
        {weighed ? (
          <Text style={font.tiny}>
            Tartılı ürünlerde tutar kapıda gerçek gramaja göre ±%{WEIGHED_TOLERANCE_PERCENT} değişebilir.
          </Text>
        ) : null}
      </Card>

      <View style={{ flex: 1 }} />
      <View style={{ alignSelf: 'stretch', gap: spacing.md }}>
        <Button
          title="Siparişi Takip Et"
          icon="navigate"
          size="lg"
          variant="accent"
          onPress={() => router.replace({ pathname: '/track/[code]', params: { code: trackingCode } })}
        />
        <Pressable
          style={styles.share}
          onPress={() => Share.share({ message: `Köşk Manav siparişim: ${orderNumber} — takip kodu: ${trackingCode}` })}>
          <Ionicons name="share-outline" size={18} color={colors.leaf} />
          <Text style={{ color: colors.leaf, fontWeight: '700' }}>Takip kodunu paylaş</Text>
        </Pressable>
        <Button title="Alışverişe Devam Et" variant="outline" onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white, alignItems: 'center', paddingHorizontal: spacing.xl, gap: spacing.lg },
  circle: { width: 130, height: 130, borderRadius: 65, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  sub: { color: colors.muted, textAlign: 'center', fontSize: 15, lineHeight: 21 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  share: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm },
});
