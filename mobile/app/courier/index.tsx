import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, RefreshControl, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { ORDER_STATUSES, PAYMENT_METHODS, SUBSTITUTION_PREFS, type SubstitutionPref } from '@shared/constants';
import { computeFinalTotal, isWeighedLine } from '@shared/pricing';

import { courierAdjust, courierUpdateStatus, fetchCourierActiveOrders } from '@/api/orders';
import type { CourierAdjustItem, Order } from '@/api/types';
import { VehicleBadge } from '@/components/VehicleBadge';
import { Badge, Button, Card, EmptyState, ErrorBanner } from '@/components/ui';
import { usePolling } from '@/hooks/usePolling';
import { useCourier } from '@/store/courier';
import { colors, font, radius, spacing } from '@/theme';
import { formatQty, formatTL, formatTime, unitLabel } from '@/utils/format';

type AdjustRow = CourierAdjustItem;
const rowsOf = (o: Order): AdjustRow[] =>
  (o.items ?? []).filter((i) => i.id).map((i) => ({ id: String(i.id), deliveredQty: i.deliveredQty ?? null, removed: Boolean(i.removed) }));
const qtyText = (n: number | null) => (n == null ? '' : String(n).replace('.', ','));
const parseQty = (v: string) => {
  const t = v.replace(',', '.').replace(/[^\d.]/g, '');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

// Kapıda düzenle: tartılı ürünlerin gerçek miktarı ve müşterinin almadığı / olmayan ürünler
function DoorAdjust({ order, token, onSaved }: { order: Order; token: string; onSaved: () => Promise<void> | void }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<AdjustRow[]>(() => rowsOf(order));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const items = order.items ?? [];
  const patch = (id: string, p: Partial<AdjustRow>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const preview = computeFinalTotal(
    items.map((i) => {
      const r = rows.find((x) => x.id === String(i.id));
      return { quantity: i.quantity, unitPrice: i.unitPrice, deliveredQty: r?.deliveredQty, removed: r?.removed };
    }),
    order.discount ?? 0,
    order.deliveryFee ?? 0,
  ).total;

  const toggle = () => {
    if (!open) {
      const fresh = rowsOf(order);
      setRows(fresh);
      setDrafts(Object.fromEntries(fresh.map((r) => [r.id, qtyText(r.deliveredQty)])));
    }
    setOpen((v) => !v);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await courierAdjust(token, order.id, rows);
      Alert.alert('Kaydedildi', `Tahsil edilecek: ${formatTL(res.finalTotal)}`);
      setOpen(false);
      await onSaved();
    } catch (e) {
      Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : 'Tekrar deneyin');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Button title={open ? 'Düzenlemeyi kapat' : 'Kapıda düzenle'} icon="options-outline" variant="outline" size="sm" onPress={toggle} />
      {open ? (
        <View style={{ gap: spacing.sm }}>
          {items.map((i) => {
            const r = rows.find((x) => x.id === String(i.id));
            if (!r) return null;
            return (
              <View key={r.id} style={[styles.adjRow, r.removed && { backgroundColor: colors.dangerSoft }]}>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={[font.body, { fontWeight: '800' }, r.removed && { textDecorationLine: 'line-through', color: colors.muted }]} numberOfLines={1}>
                    {i.name}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={font.tiny}>Sipariş: {formatQty(i.quantity, i.unit)}</Text>
                    {isWeighedLine(i) ? <Badge label="tartılı" tone="sun" /> : null}
                  </View>
                </View>
                <View style={[styles.qtyBox, r.removed && { opacity: 0.4 }]}>
                  <TextInput
                    style={styles.qtyInput}
                    editable={!r.removed}
                    keyboardType="decimal-pad"
                    placeholder={qtyText(i.quantity)}
                    placeholderTextColor={colors.placeholder}
                    value={drafts[r.id] ?? ''}
                    onChangeText={(v) => {
                      setDrafts((d) => ({ ...d, [r.id]: v }));
                      patch(r.id, { deliveredQty: parseQty(v) });
                    }}
                    accessibilityLabel={`${i.name} gerçek miktar`}
                  />
                  <Text style={font.tiny}>{unitLabel(i.unit)}</Text>
                </View>
                <Pressable onPress={() => patch(r.id, { removed: !r.removed })} style={[styles.removeBtn, r.removed && styles.removeBtnOn]}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: r.removed ? colors.white : colors.danger }}>Almadı/Yok</Text>
                </Pressable>
              </View>
            );
          })}
          <View style={[styles.rowBetween, { alignItems: 'center' }]}>
            <Text style={{ fontWeight: '900', color: colors.ink }}>Yeni tutar: {formatTL(preview)}</Text>
            <Button title="Kaydet" size="sm" icon="save-outline" loading={saving} onPress={save} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const slotText = (o: Order) => {
  if (o.deliveryType !== 'scheduled' || !o.slotLabel) return null;
  const [, m, d] = (o.slotDate ?? '').slice(0, 10).split('-');
  return `${d && m ? `${d}.${m} ` : ''}${o.slotLabel.replace('-', '–')}`;
};

function OrderCard({
  order,
  token,
  onAction,
  onSaved,
  busy,
}: {
  order: Order;
  token: string;
  onAction: (o: Order, s: 'on_the_way' | 'delivered') => void;
  onSaved: () => Promise<void> | void;
  busy: boolean;
}) {
  const onTheWay = order.status === 'on_the_way';
  const hasPin = order.lat != null && order.lng != null;
  const mapsUrl = hasPin
    ? `https://www.google.com/maps/search/?api=1&query=${order.lat},${order.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${order.address}, ${order.neighborhood}, Osmaniye`)}`;
  const amount = order.finalTotal ?? order.total;
  const slot = slotText(order);
  const change = order.paymentMethod === 'cash' && order.cashChangeFor ? order.cashChangeFor : null;
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={styles.rowBetween}>
        <View style={{ gap: 2 }}>
          <Text style={[font.h3, { color: colors.forestDark, fontWeight: '900' }]}>#{order.orderNumber}</Text>
          <Text style={font.tiny}>
            {formatTime(order.createdAt)} • {order.items?.length ?? 0} kalem
          </Text>
        </View>
        <Badge label={ORDER_STATUSES[order.status]} tone={onTheWay ? 'lime' : 'leaf'} />
      </View>

      <View style={styles.block}>
        <Ionicons name="person-outline" size={18} color={colors.forest} />
        <Text style={[font.h3, { flex: 1 }]}>{order.customerName}</Text>
        <Pressable style={styles.callBtn} onPress={() => Linking.openURL(`tel:${order.phone.replace(/[^\d+]/g, '')}`)}>
          <Ionicons name="call" size={16} color={colors.white} />
          <Text style={{ color: colors.white, fontWeight: '800', fontSize: 13 }}>{order.phone}</Text>
        </Pressable>
      </View>

      <View style={[styles.block, { alignItems: 'stretch', flexDirection: 'column', gap: spacing.sm }]}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Ionicons name="location-outline" size={18} color={colors.forest} style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={[font.body, { fontWeight: '800', color: colors.forestDark }]}>{order.neighborhood} Mah.</Text>
            <Text style={font.body}>{order.address}</Text>
            {order.directions ? <Text style={font.small}>Tarif: {order.directions}</Text> : null}
          </View>
        </View>
        <Pressable style={styles.mapLink} onPress={() => Linking.openURL(mapsUrl)}>
          <Ionicons name="navigate-circle" size={20} color={colors.forest} />
          <Text style={{ color: colors.forest, fontWeight: '800' }}>Haritada aç{hasPin ? ' (konum pini)' : ''}</Text>
        </Pressable>
      </View>

      <View style={styles.badges}>
        {slot ? <Badge label={`Randevu ${slot}`} tone="info" icon="calendar-outline" /> : null}
        <Badge label={`Yoksa: ${SUBSTITUTION_PREFS[(order.substitutionPref ?? 'call') as SubstitutionPref]}`} tone="grape" icon="swap-horizontal" />
        {order.contactless ? <Badge label="Temassız" tone="tomato" icon="hand-left-outline" /> : null}
        {order.dontRingBell ? <Badge label="Zili çalmayın" tone="danger" icon="notifications-off-outline" /> : null}
        {change ? <Badge label={`${formatTL(change)} üstü getir`} tone="sun" icon="cash-outline" /> : null}
      </View>

      {order.note ? (
        <View style={[styles.block, { backgroundColor: colors.warningSoft }]}>
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.warning} />
          <Text style={{ flex: 1, color: colors.warning, fontSize: 13 }}>{order.note}</Text>
        </View>
      ) : null}

      <View style={{ gap: 2 }}>
        {order.items?.map((i, idx) => (
          <Text key={i.id ?? idx} style={[font.small, i.removed ? { textDecorationLine: 'line-through' } : null]}>
            • {i.name} — {formatQty(i.quantity, i.unit)}
            {i.deliveredQty != null && !i.removed ? ` → ${formatQty(i.deliveredQty, i.unit)}` : ''}
            {i.removed ? ' (almadı)' : ''}
          </Text>
        ))}
      </View>

      <View style={styles.collect}>
        <Ionicons name={order.paymentMethod === 'cash' ? 'cash-outline' : 'card-outline'} size={22} color={colors.sunText} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.sunText, fontWeight: '900', fontSize: 16 }}>
            Tahsil edilecek: {formatTL(amount)}
            {amount !== order.total ? <Text style={styles.oldAmount}> {formatTL(order.total)}</Text> : null}
          </Text>
          <Text style={{ color: colors.sunText, fontSize: 12 }}>{PAYMENT_METHODS[order.paymentMethod]}</Text>
          {change ? (
            <Text style={{ color: colors.sunText, fontSize: 13, fontWeight: '800' }}>
              {formatTL(change)} üstü getir{change > amount ? ` → para üstü ${formatTL(change - amount)}` : ''}
            </Text>
          ) : null}
        </View>
        <VehicleBadge vehicle={order.deliveryVehicle} />
      </View>

      <DoorAdjust order={order} token={token} onSaved={onSaved} />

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
        `${order.customerName} — ${formatTL(order.finalTotal ?? order.total)} ${order.paymentMethod === 'cash' ? 'nakit' : 'kartla'} tahsil edildi mi?`,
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
        renderItem={({ item }) => <OrderCard order={item} token={token} onAction={doAction} onSaved={load} busy={busyId === String(item.id)} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  block: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.canvas, borderRadius: radius.md, padding: spacing.md },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.leaf, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  collect: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.sunSoft, borderRadius: radius.md, padding: spacing.md },
  oldAmount: { fontSize: 12, fontWeight: '500', textDecorationLine: 'line-through', color: colors.muted },
  mapLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  adjRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.canvas, borderRadius: radius.sm, padding: spacing.sm },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 8, backgroundColor: colors.white },
  qtyInput: { width: 54, height: 38, fontSize: 15, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  removeBtn: { borderWidth: 1.5, borderColor: colors.danger, borderRadius: radius.sm, paddingHorizontal: 8, height: 40, justifyContent: 'center' },
  removeBtnOn: { backgroundColor: colors.danger },
  hero: { backgroundColor: colors.mint, borderRadius: radius.xl, padding: spacing.xl, flexDirection: 'row', alignItems: 'center' },
  onlineCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
