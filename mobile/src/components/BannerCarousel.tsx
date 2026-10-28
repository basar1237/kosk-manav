// Ana sayfa kampanya slider'ı (CMS: Reklamlar & Bannerlar)
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';

import { mediaUrl } from '@/api/client';
import type { Banner } from '@/api/types';
import { colors, isDarkColor, radius, spacing } from '@/theme';

type Props = { banners: Banner[]; onPress: (b: Banner) => void };

export function BannerCarousel({ banners, onPress }: Props) {
  const { width } = useWindowDimensions();
  const itemWidth = width - spacing.lg * 2;
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const listRef = useRef<FlatList<Banner>>(null);

  // Otomatik kaydırma
  useEffect(() => {
    if (banners.length < 2) return;
    const id = setInterval(() => {
      const next = (indexRef.current + 1) % banners.length;
      indexRef.current = next;
      listRef.current?.scrollToOffset({ offset: next * (itemWidth + spacing.md), animated: true });
      setIndex(next);
    }, 5000);
    return () => clearInterval(id);
  }, [banners.length, itemWidth]);

  if (!banners.length) return null;

  return (
    <View>
      <FlatList
        ref={listRef}
        data={banners}
        horizontal
        keyExtractor={(b) => String(b.id)}
        showsHorizontalScrollIndicator={false}
        snapToInterval={itemWidth + spacing.md}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / (itemWidth + spacing.md));
          indexRef.current = i;
          setIndex(i);
        }}
        renderItem={({ item }) => {
          const img = mediaUrl(typeof item.image === 'object' ? item.image : null, 'banner');
          // Koyu CMS renkleri açık temada nane zemine çevrilir
          const bg = !item.bgColor || isDarkColor(item.bgColor) ? colors.mint : item.bgColor;
          return (
            <Pressable onPress={() => onPress(item)} style={[styles.banner, { width: itemWidth, backgroundColor: bg }]}>
              {img ? (
                <>
                  <Image source={{ uri: img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                  <View style={styles.shade} />
                  <View style={styles.photoText}>
                    <Text style={[styles.title, { color: colors.white }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    {item.ctaLabel ? (
                      <View style={[styles.cta, { backgroundColor: colors.white }]}>
                        <Text style={[styles.ctaText, { color: colors.forest }]}>{item.ctaLabel}</Text>
                      </View>
                    ) : null}
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.textCol}>
                    <Text style={[styles.title, { color: colors.ink }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    {item.ctaLabel ? (
                      <View style={[styles.cta, { backgroundColor: colors.leaf }]}>
                        <Text style={[styles.ctaText, { color: colors.white }]}>{item.ctaLabel}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.emoji}>{item.emoji || '🍉'}</Text>
                </>
              )}
            </Pressable>
          );
        }}
      />
      {banners.length > 1 ? (
        <View style={styles.dots}>
          {banners.map((b, i) => (
            <View key={String(b.id)} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 180, borderRadius: radius.xl, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', padding: spacing.xl },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '65%', backgroundColor: 'rgba(29, 43, 35, 0.32)' },
  photoText: { position: 'absolute', left: spacing.xl, right: spacing.xl, bottom: spacing.lg, gap: 8 },
  textCol: { flex: 1, gap: 10 },
  title: { fontSize: 21, fontWeight: '900', letterSpacing: -0.3 },
  cta: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  ctaText: { fontWeight: '800', fontSize: 12 },
  emoji: { fontSize: 84, marginLeft: spacing.sm },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: spacing.md },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 18, backgroundColor: colors.leaf },
});
