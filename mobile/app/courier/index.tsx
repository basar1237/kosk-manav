import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, RefreshControl, StyleSheet, Switch, Text, View } from 'react-native';

import { ORDER_STATUSES, PAYMENT_METHODS } from '@shared/constants';

import { courierUpdateStatus, fetchCourierActiveOrders } from '@/api/orders';
import type { Order } from '@/api/types';
import { VehicleBadge } from '@/components/VehicleBadge';
import { Badge, Button, Card, EmptyState, ErrorBanner } from '@/components/ui';
import { usePolling } from '@/hooks/usePolling';
import { useCourier } from '@/store/courier';
import { colors, font, radius, spacing } from '@/theme';
import { formatQty, formatTL, formatTime } from '@/utils/format';

function OrderCard({ order, onAction, busy }: { order: Order; onAction: (o: Order, s: 'on_the_way' | 'delivered') => void; busy: boolean }) {
  const onTheWay = order.status === 'on_the_way';
  const mapsQuery = encodeURIComponent(`${order.address}, ${order.neighborhood}, Osmaniye Merkez`);
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={styles.rowBetween}>
        <View style={{ gap: 2 }}>
          <Text style={font.h3}>{order.orderNumber}</Text>
          <Text style={font.tiny}>{formatTime(order.createdAt)} • {order.items?.length ?? 0} kalem</Text>
        </View>
        <Badge label={ORDER_STATUSES[order.status]} tone={onTheWay ? 'lime' : 'leaf'} />
      </View>

      <View style={styles.block}>
        <Ionicons name="person-outline" size={18} color={colors.forest} />
        <Text style={[font.h3, { flex: 1 }]}>{order.customerName}</Text>
        <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${order.phone}`)}>
          <Ionicons name="call" size={16} color={colors.white} />
          <Text style={{ color: colors.white, fontWeight: '800', fontSize: 13 }}>{order.phone}</Text>
        </Pressable>
      </View>

      <Pressable style={styles.block} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`)}>
        <Ionicons name="location-outline" size={18} color={colors.forest} />
        <View style={{ flex: 1 }}>
          <Text style={[font.body, { fontWeight: '700' }]}>{order.neighborhood} Mah.</Text>
          <Text style={font.body}>{order.address}</Text>
          {order.directions ? <Text style={font.small}>Tarif: {order.directions}</Text> : null}
        </View>
        <Ionicons name="navigate-circle" size={26} color={colors.leaf} />
      </Pressable>

      {order.note ? (
        <View style={[styles.block, { backgroundColor: colors.warningSoft }]}>
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.warning} />
          <Text style={{ flex: 1, color: colors.warning, fontSize: 13 }}>{order.note}</Text>
        </View>
      ) : null}

      <View style={{ gap: 2 }}>
        {order.items?.map((i, idx) => (
          <Text key={i.id ?? idx} style={font.small}>
            • {i.name} — {formatQty(i.quantity, i.unit)}
          </Text>
        ))}
      </View>

      <View style={styles.collect}>
        <Ionicons name={order.paymentMethod === 'cash' ? 'cash-outline' : 'card-outline'} size={22} color={colors.forest} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.forest, fontWeight: '900', fontSize: 16 }}>
            Kapıda {formatTL(order.total)} tahsil et
          </Text>
          <Text style={{ color: colors.forest, fontSize: 12 }}>{PAYMENT_METHODS[order.paymentMethod]}</Text>
        </View>
        <VehicleBadge vehicle={order.deliveryVehicle} />
      </View>

      {onTheWay ? (
        <Button title="Teslim Ettim" icon="checkmark-done" size="lg" loading={busy} onPress={() => onAction(order, 'delivered')} />
      ) : (
        <Button title="Yola Çıktım" icon="bicycle" size="lg" variant="accent" loading={busy} onPress={() => onAction(order, 'on_the_way')} />
      )}
    </Card>
  );
}

export default function CourierHomeScreen() {
  const { token, user, hydrated, online, lastSentAt, locationError, goOnline, goOffline, logout } = useCourier();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      setOrders(await fetchCourierActiveOrders(token));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Siparişler yüklenemedi');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  // Yeni atamaları yakalamak için periyodik yenileme
  usePolling(load, 20_000, Boolean(token));

  const toggleOnline = async (v: boolean) => {
    setToggling(true);
    try {
      if (v) await goOnline();
      else await goOffline();
    } finally {
      setToggling(false);
    }
  };

  const doAction = (order: Order, status: 'on_the_way' | 'delivered') => {
    const run = async () => {
      if (!token) return;
      setBusyId(String(order.id));
      try {
        await courierUpdateStatus(token, order.id, status);
        // Yola çıkınca konum paylaşımı kapalıysa aç
        if (status === 'on_the_way' && !useCourier.getState().online) await goOnline();
        await load();
      } catch (e) {
        Alert.alert('İşlem başarısız', e instanceof Error ? e.message : 'Tekrar deneyin');
      } finally {
        setBusyId(null);
      }
    };
    if (status === 'delivered') {
      Alert.alert(
        'Teslim edildi mi?',
        `${order.customerName} — ${formatTL(order.total)} ${order.paymentMethod === 'cash' ? 'nakit' : 'kartla'} tahsil edildi mi?`,
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Evet, teslim ettim', onPress: () => void run() },
        ],
      );
    } else void run();
  };

  const confirmLogout = () =>
    Alert.alert('Çıkış yap', 'Konum paylaşımı kapatılacak ve çevrimdışı olacaksınız.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış yap',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/account');
        },
      },
    ]);

  if (!hydrated) return <ActivityIndicator style={{ flex: 1 }} color={colors.leaf} />;
  if (!token) return <Redirect href="/courier/login" />;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={confirmLogout} hitSlop={10}>
              <Ionicons name="log-out-outline" size={24} color={colors.forest} />
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.leaf} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.lg }}>
            <View style={styles.hero}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: colors.muted, fontSize: 13 }}>Merhaba</Text>
                <Text style={{ color: colors.forestDark, fontSize: 22, fontWeight: '900' }}>{user?.name ?? 'Kurye'}</Text>
                {user?.plate ? <Text style={{ color: colors.leaf, fontWeight: '700' }}>{user.plate}</Text> : null}
              </View>
              <Text style={{ fontSize: 44 }}>{user?.vehicle === 'car' ? '🚚' : '🛵'}</Text>
            </View>

            <Card style={styles.onlineCard}>
              <View style={[styles.dot, { backgroundColor: online ? colors.leaf : colors.muted }]} />
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>{online ? 'Çevrimiçi — konum paylaşılıyor' : 'Çevrimdışı'}</Text>
                <Text style={font.tiny}>
                  {online
                    ? lastSentAt
                      ? `Son gönderim: ${formatTime(new Date(lastSentAt).toISOString())} • her 10 sn`
                      : 'Konum alınıyor…'
                    : 'Teslimata çıkarken açın; müşteri sizi haritada görür.'}
                </Text>
              </View>
              {toggling ? (
                <ActivityIndicator color={colors.leaf} />
              ) : (
                <Switch value={online} onValueChange={toggleOnline} trackColor={{ true: colors.leaf, false: colors.border }} thumbColor={colors.white} />
              )}
            </Card>
            {locationError ? <ErrorBanner message={locationError} /> : null}
            {error ? <ErrorBanner message={error} onRetry={load} /> : null}
            <Text style={font.h2}>Aktif teslimatlar ({orders.length})</Text>
          </View>
        }
        ListEmptyComponent={loading ? undefined : <EmptyState emoji="📦" title="Atanmış sipariş yok" text="Yeni sipariş atandığında burada görünecek." />}
        renderItem={({ item }) => <OrderCard order={item} onAction={doAction} busy={busyId === String(item.id)} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  block: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.canvas, borderRadius: radius.md, padding: spacing.md },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.leaf, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  collect: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md },
  hero: { backgroundColor: colors.mint, borderRadius: radius.xl, padding: spacing.xl, flexDirection: 'row', alignItems: 'center' },
  onlineCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
