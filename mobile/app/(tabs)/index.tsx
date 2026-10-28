import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BRAND } from '@shared/constants';

import type { Product } from '@/api/types';
import { BannerCarousel, PromoTiles } from '@/components/BannerCarousel';
import { EmojiTile } from '@/components/EmojiTile';
import { ProductCard } from '@/components/ProductCard';
import { ErrorBanner, SectionHeader } from '@/components/ui';
import { useCatalog } from '@/store/catalog';
import { colors, isDarkColor, radius, softShadow, spacing } from '@/theme';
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
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: 2, paddingBottom: spacing.md, gap: spacing.md }}
        renderItem={({ item }) => <ProductCard product={item} width={156} />}
      />
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { products, categories, banners, settings, loading, error, load } = useCatalog();

  const sliderBanners = useMemo(() => banners.filter((b) => b.placement === 'app' || b.placement === 'hero'), [banners]);
  const stripBanners = useMemo(() => banners.filter((b) => b.placement === 'home_middle'), [banners]);
  const seasonal = useMemo(() => products.filter(isSeasonalNow), [products]);
  const onSale = useMemo(() => products.filter(hasDiscount), [products]);
  const featured = useMemo(() => products.filter((p) => p.isFeatured), [products]);
  const ctx = { products, categories, settings };
  const eta = settings?.avgDeliveryMinutes ?? 40;
  const perks = [
    { icon: 'flash' as const, t: `${Math.max(eta - 10, 15)}–${eta} dk teslimat` },
    { icon: 'cash-outline' as const, t: 'Kapıda nakit / kart' },
    { icon: 'leaf' as const, t: 'Her sabah taze' },
    { icon: 'car-outline' as const, t: 'Toplu siparişe araç' },
  ];
  // Kategori kutuları: 4 sütun ızgara
  const catCols = 4;
  const catSize = Math.floor((width - spacing.lg * 2 - spacing.md * (catCols - 1)) / catCols);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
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
      {stripBanners.length ? (
        <View style={{ marginTop: spacing.md }}>
          <PromoTiles banners={stripBanners} onPress={(b) => handleBannerLink(b, ctx)} />
        </View>
      ) : null}

      {/* Avantaj şeridi */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.lg }} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        {perks.map((p) => (
          <View key={p.t} style={styles.perk}>
            <Ionicons name={p.icon} size={15} color={colors.forest} />
            <Text style={styles.perkText}>{p.t}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Kategoriler: yuvarlatılmış kare fotoğraf kutuları */}
      {categories.length ? (
        <View style={{ marginTop: spacing.xxl }}>
          <SectionHeader title="Kategoriler" action="Tümü" onAction={() => openSearch()} />
          <View style={styles.catGrid}>
            {categories.map((item) => (
              <Pressable key={String(item.id)} style={[styles.cat, { width: catSize }]} onPress={() => openSearch({ category: String(item.id) })}>
                <View style={[styles.catImg, { width: catSize, height: catSize }]}>
                  <EmojiTile
                    imageUrl={categoryPhoto(item, products)}
                    emoji={item.emoji}
                    color={!item.color || isDarkColor(item.color) ? colors.mint : item.color}
                    size={catSize - 6}
                    emojiSize={Math.round(catSize * 0.42)}
                    rounded={18}
                  />
                </View>
                <Text style={styles.catName} numberOfLines={2}>
                  {item.name}
                </Text>
              </Pressable>
            ))}
            <Pressable style={[styles.cat, { width: catSize }]} onPress={() => openSearch({ filter: 'discount' })}>
              <View style={[styles.catImg, styles.catPromo, { width: catSize, height: catSize }]}>
                <Text style={{ fontSize: Math.round(catSize * 0.4), fontWeight: '900', color: colors.white }}>%</Text>
              </View>
              <Text style={styles.catName}>Kampanyalar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <ProductRow title="Mevsimin Tazeleri 🍊" products={seasonal} filter="seasonal" />
      <ProductRow title="İndirimdekiler" products={onSale} filter="discount" />

      <ProductRow title="Çok Satanlar 🔥" products={featured} filter="featured" />

      {/* Toplu alım */}
      <Pressable style={styles.bulk} onPress={() => openBulkOrder(settings)}>
        <Text style={{ fontSize: 40 }}>📦</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.bulkTitle}>Toplu alım</Text>
          <Text style={styles.bulkText}>Kasa / çuval fiyatı</Text>
        </View>
        <View style={styles.bulkBtn}>
          <Ionicons name="logo-whatsapp" size={16} color={colors.sunText} />
          <Text style={{ color: colors.sunText, fontWeight: '900', fontSize: 13 }}>Teklif Al</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.canvas, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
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
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  perkText: { fontSize: 12.5, fontWeight: '700', color: colors.forestDark },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingHorizontal: spacing.lg },
  cat: { alignItems: 'center', gap: 6 },
  catImg: { borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...softShadow },
  catPromo: { backgroundColor: colors.tomato },
  catName: { fontSize: 12, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  bulk: {
    marginTop: spacing.xxl,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.forest,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bulkTitle: { fontSize: 17, fontWeight: '900', color: colors.white },
  bulkText: { fontSize: 12.5, color: colors.white, opacity: 0.9 },
  bulkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.sun, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9 },
});
