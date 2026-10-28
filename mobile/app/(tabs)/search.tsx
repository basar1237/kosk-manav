import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductCard } from '@/components/ProductCard';
import { EmptyState, ErrorBanner } from '@/components/ui';
import { useCatalog } from '@/store/catalog';
import { colors, radius, spacing } from '@/theme';
import { normalize } from '@/utils/format';
import type { ProductFilter } from '@/utils/links';
import { hasDiscount, isSeasonalNow, productCategoryId } from '@/utils/product';

const FILTERS: { key: ProductFilter; label: string }[] = [
  { key: 'seasonal', label: '🍉 Mevsimdekiler' },
  { key: 'discount', label: '🔥 İndirimdekiler' },
  { key: 'featured', label: '⭐ Çok Satanlar' },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string; filter?: ProductFilter; q?: string }>();
  const { products, categories, loading, error, load } = useCatalog();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [filter, setFilter] = useState<ProductFilter | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Başka ekrandan parametreyle gelindiğinde filtreleri uygula
  useEffect(() => {
    setCategory(params.category ?? null);
    setFilter(params.filter ?? null);
    if (params.q !== undefined) {
      setQuery(params.q);
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [params.category, params.filter, params.q]);

  const results = useMemo(() => {
    const q = normalize(query);
    return products.filter((p) => {
      if (category && String(productCategoryId(p)) !== category) return false;
      if (filter === 'seasonal' && !isSeasonalNow(p)) return false;
      if (filter === 'discount' && !hasDiscount(p)) return false;
      if (filter === 'featured' && !p.isFeatured) return false;
      if (q && !normalize(p.name).includes(q)) return false;
      return true;
    });
  }, [products, query, category, filter]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>Kategoriler</Text>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Ürün ara…"
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Tümü" active={!category && !filter} onPress={() => { setCategory(null); setFilter(null); }} />
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(filter === f.key ? null : f.key)} />
          ))}
          {categories.map((c) => (
            <Chip
              key={String(c.id)}
              label={`${c.emoji ?? ''} ${c.name}`.trim()}
              active={category === String(c.id)}
              onPress={() => setCategory(category === String(c.id) ? null : String(c.id))}
            />
          ))}
        </ScrollView>
      </View>

      {error && !products.length ? <ErrorBanner message={error} onRetry={() => load(true)} /> : null}

      <FlatList
        data={results}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing.lg }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl * 2, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={loading && products.length > 0} onRefresh={() => load(true)} tintColor={colors.leaf} />}
        ListHeaderComponent={
          results.length ? <Text style={styles.count}>{results.length} ürün</Text> : undefined
        }
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState emoji="🔍" title="Ürün bulunamadı" text="Farklı bir kelime deneyin ya da filtreleri temizleyin." />
          )
        }
        renderItem={({ item, index }) => (
          // Tek kalan son kartın tam genişliğe yayılmasını önle
          <View style={{ flex: 1, maxWidth: results.length % 2 === 1 && index === results.length - 1 ? '50%' : undefined, paddingRight: results.length % 2 === 1 && index === results.length - 1 ? spacing.lg / 2 : 0 }}>
            <ProductCard product={item} />
          </View>
        )}
      />
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.white, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md },
  title: { color: colors.ink, fontSize: 24, fontWeight: '900' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, borderRadius: radius.pill, backgroundColor: colors.mint, paddingHorizontal: spacing.lg },
  input: { flex: 1, fontSize: 15, color: colors.ink, height: '100%' },
  chips: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: radius.pill, backgroundColor: colors.mint, justifyContent: 'center' },
  chipActive: { backgroundColor: colors.leaf },
  chipText: { fontWeight: '700', color: colors.forest, fontSize: 13 },
  count: { color: colors.muted, fontSize: 13, marginBottom: -4 },
});
