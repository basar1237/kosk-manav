import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DEFAULT_STORE_LOCATION, MONTHS, ORDER_STATUSES, PAYMENT_METHODS, WEIGHED_TOLERANCE_PERCENT } from '@shared/constants';

import { trackOrder } from '@/api/orders';
import type { TrackingInfo } from '@/api/types';
import { RateBox } from '@/components/RateBox';
import { StatusStepper } from '@/components/StatusStepper';
import { TrackingMap } from '@/components/TrackingMap';
import { VehicleBadge } from '@/components/VehicleBadge';
import { Card, EmptyState, ErrorBanner, Row } from '@/components/ui';
import { usePolling } from '@/hooks/usePolling';
import { colors, font, radius, spacing } from '@/theme';
import { formatDateTime, formatTL, formatTime } from '@/utils/format';

const POLL_MS = 10_000;

// "2026-10-28" → "28 Ekim"
const slotDay = (ymd?: string | null) => {
  if (!ymd) return '';
  const [, m, d] = ymd.split('-').map(Number);
  return `${d} ${MONTHS[m - 1] ?? ''}`;
};

export default function TrackingScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [info, setInfo] = useState<TrackingInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!code) return;
    try {
      const res = await trackOrder(code);
      setInfo(res);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sipariş bulunamadı');
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  // Teslim edilene / iptal edilene kadar 10 sn'de bir yenile
  const active = !info || (info.status !== 'delivered' && info.status !== 'cancelled');
  usePolling(load, POLL_MS, active);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.leaf} />;
  if (!info) return <EmptyState emoji="🔎" title="Sipariş bulunamadı" text={error ?? 'Takip kodunu kontrol edin.'} />;

  const store = {
    lat: info.store?.lat ?? DEFAULT_STORE_LOCATION.lat,
    lng: info.store?.lng ?? DEFAULT_STORE_LOCATION.lng,
  };
  const courierLoc = info.courier?.location?.lat && info.courier.location.lng ? { lat: info.courier.location.lat, lng: info.courier.location.lng } : null;
  const scheduled = info.deliveryType === 'scheduled' && info.slotLabel;
  const open = info.status !== 'delivered' && info.status !== 'cancelled';
  const eta = !open
    ? null
    : scheduled
      ? `${slotDay(info.slotDate)} ${info.slotLabel!.replace('-', '–')}`
      : info.estimatedMinutes
        ? formatTime(new Date(new Date(info.createdAt).getTime() + info.estimatedMinutes * 60_000).toISOString())
        : null;
  // Kapıda kesinleşen tutar farklıysa göster
  const finalDiffers = info.finalTotal != null && info.finalTotal !== info.total;

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.leaf}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }>
      {error ? <ErrorBanner message={error} /> : null}

      <View style={styles.statusCard}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.statusLabel}>Sipariş durumu</Text>
          <Text style={styles.statusText}>{ORDER_STATUSES[info.status]}</Text>
          {eta ? <Text style={styles.eta}>{scheduled ? 'Randevu' : 'Tahmini teslim'}: {eta}</Text> : null}
          {info.status === 'delivered' && info.deliveredAt ? (
            <Text style={styles.eta}>Teslim: {formatDateTime(info.deliveredAt)}</Text>
          ) : null}
        </View>
        <Text style={{ fontSize: 48 }}>{info.status === 'delivered' ? '✅' : info.status === 'on_the_way' ? '🛵' : info.status === 'cancelled' ? '❌' : '🧺'}</Text>
      </View>

      {info.status === 'on_the_way' ? (
        <View style={{ gap: spacing.sm }}>
          <TrackingMap store={store} courier={courierLoc} />
          {!courierLoc ? <Text style={[font.small, { textAlign: 'center' }]}>Kurye konumu birazdan görünecek…</Text> : null}
        </View>
      ) : null}

      {info.courier && info.status === 'on_the_way' ? (
        <Card style={styles.courier}>
          <View style={styles.courierAvatar}>
            <Ionicons name={info.courier.vehicle === 'car' ? 'car' : 'bicycle'} size={24} color={colors.forest} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={font.small}>Kuryeniz</Text>
            <Text style={font.h3}>{info.courier.name ?? 'Kurye'}</Text>
          </View>
          {info.courier.phone ? (
            <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${info.courier!.phone}`)}>
              <Ionicons name="call" size={20} color={colors.white} />
            </Pressable>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <StatusStepper status={info.status} history={info.statusHistory} />
      </Card>

      <Card style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
          <Text style={font.h3}>{info.orderNumber}</Text>
          <VehicleBadge vehicle={info.deliveryVehicle} />
        </View>
        <Row label="Takip kodu" value={info.trackingCode} />
        <Row label="Sipariş tarihi" value={formatDateTime(info.createdAt)} />
        {info.neighborhood ? <Row label="Mahalle" value={info.neighborhood} /> : null}
        <Row label="Ürün sayısı" value={`${info.itemCount} kalem`} />
        <Row label="Ödeme" value={PAYMENT_METHODS[info.paymentMethod] ?? info.paymentMethod} />
        {finalDiffers ? (
          <>
            <Row label="Sipariş tutarı" value={formatTL(info.total)} />
            <Row label="Kesin tutar" value={formatTL(info.finalTotal!)} bold valueColor={colors.forestDark} />
            <Text style={font.tiny}>Tartılı ürünlerin gerçek gramajı / teslim edilmeyen ürünlere göre güncellendi.</Text>
          </>
        ) : (
          <>
            <Row label={info.hasWeighed ? 'Tahmini tutar' : 'Toplam'} value={formatTL(info.total)} bold />
            {info.hasWeighed && info.status !== 'delivered' ? (
              <Text style={font.tiny}>Tartılı ürünlerde tutar kapıda ±%{WEIGHED_TOLERANCE_PERCENT} değişebilir.</Text>
            ) : null}
          </>
        )}
      </Card>
      {info.status === 'delivered' ? <RateBox code={info.trackingCode} rated={info.rated} initialRating={info.rating} /> : null}
      {active ? <Text style={[font.tiny, { textAlign: 'center' }]}>Bu sayfa her 10 saniyede bir otomatik yenilenir.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  statusCard: { backgroundColor: colors.mint, borderWidth: 1.5, borderColor: colors.lime, borderRadius: radius.xl, padding: spacing.xl, flexDirection: 'row', alignItems: 'center' },
  statusLabel: { color: colors.muted, fontSize: 13 },
  statusText: { color: colors.forestDark, fontSize: 24, fontWeight: '900' },
  eta: { color: colors.leaf, fontWeight: '700', fontSize: 13 },
  courier: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  courierAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  callBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.leaf, alignItems: 'center', justifyContent: 'center' },
});
