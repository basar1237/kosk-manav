// Favori kalbi: kartta fotoğrafın SOL üstünde küçük beyaz daire, detayda alt çubukta büyük yuvarlak buton
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

import type { ID } from '@/api/types';
import { favoriteIdsOf, useAuth } from '@/store/auth';
import { colors, shadow } from '@/theme';

export function FavoriteButton({ productId, variant = 'card' }: { productId: ID; variant?: 'card' | 'detail' }) {
  const active = useAuth((s) => favoriteIdsOf(s.user).includes(String(productId)));
  const toggleFavorite = useAuth((s) => s.toggleFavorite);
  const [busy, setBusy] = useState(false);

  const onPress = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await toggleFavorite(productId);
      if (res === 'auth') {
        Alert.alert('Favoriler için giriş yap', 'Beğendiğin ürünleri kaydetmek için giriş yapmalısın.', [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Giriş Yap', onPress: () => router.push('/auth/login') },
        ]);
      }
    } catch (e) {
      Alert.alert('Favori kaydedilemedi', e instanceof Error ? e.message : 'Lütfen tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  };

  const detail = variant === 'detail';
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={active ? 'Favorilerden çıkar' : 'Favorilere ekle'}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [detail ? styles.detail : styles.card, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Ionicons name={active ? 'heart' : 'heart-outline'} size={detail ? 24 : 17} color={active ? colors.danger : detail ? colors.forest : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    shadowOpacity: 0.1,
  },
  detail: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
