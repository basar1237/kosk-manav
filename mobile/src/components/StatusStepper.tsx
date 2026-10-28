// Sipariş durum adımları (ORDER_FLOW ortak sabitinden)
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { ORDER_FLOW, ORDER_STATUSES, type OrderStatus } from '@shared/constants';

import type { StatusHistoryEntry } from '@/api/types';
import { colors, font, spacing } from '@/theme';
import { formatTime } from '@/utils/format';

import type { IconName } from './ui';

const ICONS: Record<OrderStatus, IconName> = {
  pending: 'receipt-outline',
  confirmed: 'checkmark-circle-outline',
  preparing: 'basket-outline',
  on_the_way: 'bicycle-outline',
  delivered: 'home-outline',
  cancelled: 'close-circle-outline',
};

export function StatusStepper({ status, history }: { status: OrderStatus; history?: StatusHistoryEntry[] | null }) {
  if (status === 'cancelled') {
    return (
      <View style={styles.cancelled}>
        <Ionicons name="close-circle" size={22} color={colors.danger} />
        <Text style={{ color: colors.danger, fontWeight: '700' }}>{ORDER_STATUSES.cancelled}</Text>
      </View>
    );
  }
  const current = ORDER_FLOW.indexOf(status);
  const timeOf = (s: OrderStatus) => [...(history ?? [])].reverse().find((h) => h.status === s)?.at;
  return (
    <View>
      {ORDER_FLOW.map((s, i) => {
        const done = i < current;
        const active = i === current;
        const reached = done || active;
        const last = i === ORDER_FLOW.length - 1;
        return (
          <View key={s} style={styles.step}>
            <View style={styles.rail}>
              <View style={[styles.dot, reached && styles.dotDone, active && styles.dotActive]}>
                <Ionicons name={done ? 'checkmark' : ICONS[s]} size={16} color={reached ? colors.white : colors.muted} />
              </View>
              {!last ? <View style={[styles.line, done && { backgroundColor: colors.leaf }]} /> : null}
            </View>
            <View style={styles.texts}>
              <Text style={[font.h3, !reached && { color: colors.muted, fontWeight: '600' }]}>{ORDER_STATUSES[s]}</Text>
              {reached && timeOf(s) ? <Text style={font.small}>{formatTime(timeOf(s))}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: spacing.md },
  rail: { alignItems: 'center', width: 34 },
  dot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.leaf },
  dotActive: { backgroundColor: colors.forest, borderWidth: 3, borderColor: colors.lime },
  line: { width: 3, flex: 1, minHeight: 18, backgroundColor: colors.mint, marginVertical: 2 },
  texts: { paddingTop: 6, paddingBottom: spacing.lg, flex: 1 },
  cancelled: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.dangerSoft, padding: spacing.md, borderRadius: 12 },
});
