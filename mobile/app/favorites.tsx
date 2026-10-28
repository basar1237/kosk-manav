import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { ProductCard } from '@/components/ProductCard';
import { Button, EmptyState } from '@/components/ui';
import { favoriteIdsOf, useAuth } from '@/store/auth';
import { useCatalog } from '@/store/catalog';
import { colors, spacing } from '@/theme';

export default function FavoritesScreen() {
  const user = useAuth((s) => s.user);
  const refresh = useAuth((s) => s.refresh);
  const { products, loading, load } = useCatalog();

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Yayındaki ürünler katalogda; son eklenen favori başta
  const items = useMemo(() => {
    const ids = favoriteIdsOf(user).reverse();
    const byId = new Map(products.map((p) => [String(p.id), p]));
    return ids.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [user, products]);

  if (!user) {
    return (
      <EmptyState emoji="💚" title="Giriş yapın" text="Favori ürünlerinizi görmek için giriş yapmalısınız.">
        <Button title="Giriş Yap" onPress={() => router.push('/auth/login')} />
      </EmptyState>
    );
  }

  const onRefresh = () => {
    void load(true);
    void refresh().catch(() => undefined);
  };

  return (
    <FlatList
      data={items}
      keyExtractor={(p) => String(p.id)}
      numColumns={2}
      columnWrapperStyle={{ gap: spacing.lg }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl * 2, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.leaf} />}
      ListEmptyComponent={
        loading ? undefined : (
          <EmptyState emoji="🤍" title="Henüz favorin yok" text="Ürünlerdeki kalbe dokunarak favorilerine ekleyebilirsin.">
            <Button title="Ürünlere göz at" variant="outline" onPress={() => router.navigate('/search')} />
          </EmptyState>
        )
      }
      renderItem={({ item, index }) => {
        const lastOdd = items.length % 2 === 1 && index === items.length - 1;
        return (
          <View style={{ flex: 1, maxWidth: lastOdd ? '50%' : undefined, paddingRight: lastOdd ? spacing.lg / 2 : 0 }}>
            <ProductCard product={item} />
          </View>
        );
      }}
    />
  );
}
