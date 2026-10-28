// Web önizlemesi için harita yerine basit kart (react-native-maps web'i desteklemez)
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { LatLng } from '@/api/types';
import { colors, radius } from '@/theme';

type Props = { store: LatLng; courier?: LatLng | null; height?: number };

export function TrackingMap({ store, courier, height = 240 }: Props) {
  const target = courier ?? store;
  return (
    <Pressable
      onPress={() => Linking.openURL(`https://www.google.com/maps?q=${target.lat},${target.lng}`)}
      style={[styles.wrap, { height }]}>
      <Text style={{ fontSize: 42 }}>{courier ? '🛵' : '🏪'}</Text>
      <View>
        <Text style={styles.title}>{courier ? 'Kurye konumu' : 'Mağaza konumu'}</Text>
        <Text style={styles.sub}>Haritada açmak için dokunun</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', gap: 8 },
  title: { fontWeight: '800', color: colors.forest, textAlign: 'center' },
  sub: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
