// Ana sayfa vitrini (CMS: Reklamlar & Bannerlar): büyük kayan slayt + yan yana iki kampanya kutusu
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { mediaUrl } from '@/api/client';
import type { Banner } from '@/api/types';
import { colors, isDarkColor, radius, spacing } from '@/theme';

type Props = { banners: Banner[]; onPress: (b: Banner) => void };

// Renk yoksa canlı marka yeşili; açık zeminlerde koyu yazı
const palette = (b: Banner) => {
  const bg = b.bgColor || colors.forest;
  const dark = !b.bgColor || isDarkColor(b.bgColor);
  return { bg, fg: b.textColor || (dark ? colors.white : colors.ink) };
};

function Slide({ item, width, height, compact, onPress }: { item: Banner; width: number; height: number; compact?: boolean; onPress: () => void }) {
  const img = mediaUrl(typeof item.image === 'object' ? item.image : null, 'banner');
  const { bg, fg } = palette(item);
  return (
    <Pressable onPress={onPress} style={[styles.banner, { width, height, backgroundColor: bg }, compact && styles.compact]}>
      {img ? (
        <>
          <Image source={{ uri: img }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          <View style={styles.shade} />
          <View style={[styles.photoText, compact && { left: spacing.md, right: spacing.md, bottom: spacing.md }]}>
            <Text style={[styles.title, compact && styles.titleCompact, { color: colors.white }]} numberOfLines={2}>
              {item.title}
            </Text>
            {item.ctaLabel && !compact ? (
              <View style={styles.cta}>
                <Text style={styles.ctaText}>{item.ctaLabel}</Text>
              </View>
            ) : null}
          </View>
        </>
      ) : (
        <>
          <View style={styles.textCol}>
            <Text style={[styles.title, compact && styles.titleCompact, { color: fg }]} numberOfLines={compact ? 3 : 2}>
              {item.title}
            </Text>
            {item.subtitle && !compact ? (
              <Text style={[styles.subtitle, { color: fg }]} numberOfLines={2}>
                {item.subtitle}
              </Text>
            ) : null}
            {item.ctaLabel && !compact ? (
              <View style={styles.cta}>
                <Text style={styles.ctaText}>{item.ctaLabel}</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.emoji, compact && styles.emojiCompact]}>{item.emoji || '🍉'}</Text>
        </>
      )}
    </Pressable>
  );
}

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
        renderItem={({ item }) => <Slide item={item} width={itemWidth} height={Math.round(itemWidth * 0.62)} onPress={() => onPress(item)} />}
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

// Slaytın altında yan yana iki kampanya kutusu (web: .km-hero-side)
export function PromoTiles({ banners, onPress }: Props) {
  const { width } = useWindowDimensions();
  if (!banners.length) return null;
  const tiles = banners.slice(0, 2);
  const tileWidth = tiles.length === 1 ? width - spacing.lg * 2 : (width - spacing.lg * 2 - spacing.md) / 2;
  return (
    <View style={styles.promoRow}>
      {tiles.map((b) => (
        <Slide key={String(b.id)} item={b} width={tileWidth} height={118} compact onPress={() => onPress(b)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.xl, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', padding: spacing.xl },
  compact: { borderRadius: radius.lg, padding: spacing.md },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%', backgroundColor: 'rgba(23, 97, 44, 0.38)' },
  photoText: { position: 'absolute', left: spacing.xl, right: spacing.xl, bottom: spacing.lg, gap: 8 },
  textCol: { flex: 1, gap: 8 },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  titleCompact: { fontSize: 15, letterSpacing: -0.2 },
  subtitle: { fontSize: 13, fontWeight: '600', opacity: 0.9 },
  cta: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: colors.sun },
  ctaText: { fontWeight: '900', fontSize: 12.5, color: colors.sunText },
  emoji: { fontSize: 92, marginLeft: spacing.sm },
  emojiCompact: { fontSize: 40, marginLeft: 4 },
  promoRow: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: spacing.md },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 18, backgroundColor: colors.forest },
});
