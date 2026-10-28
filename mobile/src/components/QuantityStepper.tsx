import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/theme';
import { formatQty, unitStep } from '@/utils/format';

type Props = {
  quantity: number;
  unit: string;
  onIncrement: () => void;
  onDecrement: () => void;
  size?: 'sm' | 'md';
  light?: boolean;
};

export function QuantityStepper({ quantity, unit, onIncrement, onDecrement, size = 'md', light }: Props) {
  const h = size === 'sm' ? 34 : 42;
  const fg = light ? colors.forest : colors.white;
  return (
    <View style={[styles.wrap, { height: h, backgroundColor: light ? colors.mint : colors.forest }]}>
      <Pressable onPress={onDecrement} hitSlop={6} style={[styles.btn, { width: h }]} accessibilityLabel="Azalt">
        <Ionicons name={quantity <= unitStep(unit).min ? 'trash-outline' : 'remove'} size={size === 'sm' ? 16 : 20} color={fg} />
      </Pressable>
      <Text style={[styles.qty, { color: fg, fontSize: size === 'sm' ? 12 : 14 }]} numberOfLines={1}>
        {formatQty(quantity, unit)}
      </Text>
      <Pressable onPress={onIncrement} hitSlop={6} style={[styles.btn, { width: h }]} accessibilityLabel="Artır">
        <Ionicons name="add" size={size === 'sm' ? 16 : 20} color={fg} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, overflow: 'hidden' },
  btn: { height: '100%', alignItems: 'center', justifyContent: 'center' },
  qty: { flex: 1, textAlign: 'center', fontWeight: '800' },
});
