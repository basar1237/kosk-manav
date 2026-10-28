import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BRAND } from '@shared/constants';

import type { Product } from '@/api/types';
import { BannerCarousel } from '@/components/BannerCarousel';
import { EmojiTile } from '@/components/EmojiTile';
import { ProductCard } from '@/components/ProductCard';
import { ErrorBanner, SectionHeader } from '@/components/ui';
import { useCatalog } from '@/store/catalog';
import { colors, isDarkColor, radius, spacing } from '@/theme';
import { handleBannerLink, openBulkOrder, openSearch, type ProductFilter } from '@/utils/links';
import { categoryPhoto, hasDiscount, isSeasonalNow } from '@/utils/product';

function ProductRow({ title, products, filter }: { title: string; products: Product[]; filter: ProductFilter }) {
  if (!products.length) return null;
  return (
    <View style={{ marginTop: spacing.xxl }}>
      <SectionHeader title={title} action="Tümü" onAction={() => openSearch({ filter })} />
      <FlatList
        horizontal
        data={products.slice(0, 12)}
        keyExtractor={(p) => String(p.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}
        renderItem={({ item }) => <ProductCard product={item} width={150} />}
      />
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { products, categories, banners, settings, loading, error, load } = useCatalog();

  const sliderBanners = useMemo(() => banners.filter((b) => b.placement === 'app' || b.placement === 'hero'), [banners]);
  const stripBanners = useMemo(() => banners.filter((b) => b.placement === 'home_middle'), [banners]);
  const seasonal = useMemo(() => products.filter(isSeasonalNow), [products]);
  const onSale = useMemo(() => products.filter(hasDiscount), [products]);
  const featured = useMemo(() => products.filter((p) => p.isFeatured), [products]);
  const ctx = { products, categories, settings };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.white }}
      contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }}
      refreshControl={<RefreshControl refreshing={loading && products.length > 0} onRefresh={() => load(true)} tintColor={colors.leaf} />}>
      {/* Üst bölüm: logo + arama */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.headerTop}>
          <Image source={require('../../assets/images/logo.png')} style={styles.logo} />
          <View style={{ flex: 1 }}>
            <Text style={styles.brand}>{BRAND.name}</Text>
            <View style={styles.locationRow}>
              <Ionicons name="location" size={12} color={colors.leaf} />
              <Text style={styles.location}>
                {BRAND.city} • {settings?.avgDeliveryMinutes ?? 40} dk
              </Text>
            </View>
          </View>
        </View>
        <Pressable style={styles.search} onPress={() => openSearch({ q: '' })}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <Text style={{ color: colors.muted, fontSize: 15 }}>Ara</Text>
        </Pressable>
      </View>

      {error && !products.length ? <ErrorBanner message={error} onRetry={() => load(true)} /> : null}
      {settings?.acceptingOrders === false ? <ErrorBanner message="Şu an sipariş alamıyoruz." /> : null}

      <View style={{ marginTop: spacing.sm }}>
        <BannerCarousel banners={sliderBanners} onPress={(b) => handleBannerLink(b, ctx)} />
      </View>

      {/* Kategoriler: yuvarlak fotoğraflar */}
      {categories.length ? (
        <FlatList
          horizontal
          data={categories}
          keyExtractor={(c) => String(c.id)}
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: spacing.xl }}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}
          renderItem={({ item }) => (
            <Pressable style={styles.cat} onPress={() => openSearch({ category: String(item.id) })}>
              <EmojiTile
                imageUrl={categoryPhoto(item, products)}
                emoji={item.emoji}
                color={isDarkColor(item.color) ? colors.mint : item.color}
                size={72}
                emojiSize={34}
                rounded={36}
              />
              <Text style={styles.catName} numberOfLines={1}>
                {item.name}
              </Text>
            </Pressable>
          )}
        />
      ) : null}

      <ProductRow title="Mevsimde" products={seasonal} filter="seasonal" />
      <ProductRow title="İndirimde" products={onSale} filter="discount" />

      {stripBanners.length ? (
        <FlatList
          horizontal
          data={stripBanners}
          keyExtractor={(b) => String(b.id)}
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: spacing.xxl }}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          renderItem={({ item: b }) => (
            <Pressable
              onPress={() => handleBannerLink(b, ctx)}
              style={[styles.strip, { backgroundColor: !b.bgColor || isDarkColor(b.bgColor) ? colors.mint : b.bgColor }]}>
              <Text style={{ fontSize: 30 }}>{b.emoji || '🎁'}</Text>
              <Text style={styles.stripTitle} numberOfLines={2}>
                {b.title}
              </Text>
            </Pressable>
          )}
        />
      ) : null}

      <ProductRow title="Çok Satanlar" products={featured} filter="featured" />

      {/* Toplu alım */}
      <Pressable style={styles.bulk} onPress={() => openBulkOrder(settings)}>
        <Text style={{ fontSize: 40 }}>📦</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.bulkTitle}>Toplu alım</Text>
          <Text style={styles.bulkText}>Kasa / çuval fiyatı</Text>
        </View>
        <View style={styles.bulkBtn}>
          <Ionicons name="logo-whatsapp" size={16} color={colors.white} />
          <Text style={{ color: colors.white, fontWeight: '800', fontSize: 13 }}>Teklif Al</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.white, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: { width: 44, height: 44, borderRadius: 13 },
  brand: { color: colors.forestDark, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 },
  location: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    paddingHorizontal: spacing.lg,
  },
  cat: { width: 76, alignItems: 'center', gap: 6 },
  catName: { fontSize: 12, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  strip: { width: 230, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.lg, padding: spacing.lg },
  stripTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: colors.ink },
  bulk: {
    marginTop: spacing.xxl,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.mint,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bulkTitle: { fontSize: 17, fontWeight: '900', color: colors.forestDark },
  bulkText: { fontSize: 12.5, color: colors.muted },
  bulkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.leaf, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
});
