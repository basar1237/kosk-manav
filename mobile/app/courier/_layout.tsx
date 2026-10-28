// Kurye modu: müşteri uygulamasından ayrı yığın, ayrı oturum
import { Stack } from 'expo-router';

import { colors } from '@/theme';

export default function CourierLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.forest,
        headerTitleStyle: { fontWeight: '800', color: colors.ink },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.canvas },
      }}>
      <Stack.Screen name="index" options={{ title: 'Kurye Paneli' }} />
      <Stack.Screen name="login" options={{ title: 'Kurye Girişi' }} />
    </Stack>
  );
}
