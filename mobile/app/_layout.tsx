import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useAuth } from '@/store/auth';
import { useCatalog } from '@/store/catalog';
import { useCourier } from '@/store/courier';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const authHydrated = useAuth((s) => s.hydrated);
  const courierHydrated = useCourier((s) => s.hydrated);

  useEffect(() => {
    void useAuth.getState().hydrate();
    void useCourier.getState().hydrate();
    void useCatalog.getState().load();
  }, []);

  useEffect(() => {
    if (authHydrated && courierHydrated) SplashScreen.hideAsync().catch(() => undefined);
  }, [authHydrated, courierHydrated]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.white },
          headerTintColor: colors.forest,
          headerTitleStyle: { fontWeight: '800', color: colors.ink },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.canvas },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Ana Sayfa' }} />
        <Stack.Screen name="product/[id]" options={{ title: '', headerTransparent: true }} />
        <Stack.Screen name="checkout" options={{ title: 'Siparişi Tamamla' }} />
        <Stack.Screen name="order-success" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="track/[code]" options={{ title: 'Sipariş Takibi' }} />
        <Stack.Screen name="auth/login" options={{ title: 'Giriş Yap', presentation: 'modal' }} />
        <Stack.Screen name="auth/register" options={{ title: 'Üye Ol', presentation: 'modal' }} />
        <Stack.Screen name="addresses" options={{ title: 'Adreslerim' }} />
        <Stack.Screen name="orders" options={{ title: 'Siparişlerim' }} />
        <Stack.Screen name="favorites" options={{ title: 'Favorilerim' }} />
        <Stack.Screen name="courier" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
