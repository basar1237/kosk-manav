// Görsel varsa görseli, yoksa yumuşak renkli zemin üzerinde büyük emojiyi gösterir.
import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, tileColor } from '@/theme';

type Props = {
  imageUrl?: string | null;
  emoji?: string | null;
  seed?: string | number | null;
  color?: string | null;
  size?: number;
  emojiSize?: number;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
};

export function EmojiTile({ imageUrl, emoji, seed, color, size, emojiSize, rounded = radius.md, style }: Props) {
  const dim = size ? { width: size, height: size } : { width: '100%' as const, aspectRatio: 1 };
  const bg = color || tileColor(seed ?? emoji);
  return (
    <View style={[styles.tile, dim, { backgroundColor: bg, borderRadius: rounded }, style]}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <Text style={{ fontSize: emojiSize ?? (size ? size * 0.5 : 54) }}>{emoji || '🥬'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
