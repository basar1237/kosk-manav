import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { ORDER_STATUSES, type OrderStatus } from '@shared/constants';

import { fetchMyOrders } from '@/api/orders';
import type { Order } from '@/api/types';
import { TrackByCode } from '@/components/TrackByCode';
import { Button, Card, EmptyState, ErrorBanner } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { colors, font, radius, spacing } from '@/theme';
import { formatDateTime, formatTL } from '@/utils/format';

const STATUS_TONE: Record<OrderStatus, { bg: string; fg: string }> = {
  pending: { bg: colors.warningSoft, fg: colors.warning },
  confirmed: { bg: colors.mint, fg: colors.leaf },
  preparing: { bg: colors.mint, fg: colors.leaf },
  on_the_way: { bg: colors.lime, fg: colors.forest },
  delivered: { bg: colors.forest, fg: colors.white },
  cancelled: { bg: colors.dangerSoft, fg: colors.danger },
};

export default function OrdersScreen() {
  const token = useAuth((s) => s.token);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      setOrders(await fetchMyOrders(token));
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

  if (!token) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, gap: spacing.lg }}>
        <TrackByCode />
        <Card style={{ gap: spacing.md, alignItems: 'center' }}>
          <Text style={[font.small, { textAlign: 'center' }]}>Tüm siparişlerinizi görmek için giriş yapın.</Text>
          <Button title="Giriş Yap" onPress={() => router.push('/auth/login')} style={{ alignSelf: 'stretch' }} />
        </Card>
      </View>
    );
  }

  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => String(o.id)}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.leaf} />}
      ListHeaderComponent={error ? <ErrorBanner message={error} onRetry={load} /> : undefined}
      ListEmptyComponent={
        loading ? undefined : <EmptyState emoji="🧾" title="Henüz siparişiniz yok" text="İlk siparişinizde HOSGELDIN koduyla indirim kazanın." />
      }
      renderItem={({ item }) => {
        const tone = STATUS_TONE[item.status] ?? STATUS_TONE.pending;
        return (
          <Pressable onPress={() => router.push({ pathname: '/track/[code]', params: { code: item.trackingCode } })}>
            <Card style={{ gap: spacing.sm }}>
              <View style={styles.top}>
                <Text style={font.h3}>{item.orderNumber}</Text>
                <View style={[styles.status, { backgroundColor: tone.bg }]}>
                  <Text style={{ color: tone.fg, fontWeight: '800', fontSize: 11 }}>{ORDER_STATUSES[item.status]}</Text>
                </View>
              </View>
              <Text style={font.small} numberOfLines={1}>
                {item.items?.map((i) => i.name).join(', ')}
              </Text>
              <View style={styles.top}>
                <Text style={font.small}>{formatDateTime(item.createdAt)}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[font.h3, { color: colors.forest }]}>{formatTL(item.total)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </View>
              </View>
            </Card>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  status: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
});
