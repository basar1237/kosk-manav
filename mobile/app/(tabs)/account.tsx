import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@shared/constants';

import { TrackByCode } from '@/components/TrackByCode';
import { Badge, Button, Card, type IconName } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { useCatalog } from '@/store/catalog';
import { colors, font, radius, spacing } from '@/theme';

function MenuItem({ icon, label, onPress, sub }: { icon: IconName; label: string; sub?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.7 }]}>
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={20} color={colors.forest} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={font.h3}>{label}</Text>
        {sub ? <Text style={font.small}>{sub}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export default function AccountScreen() {
  const { user, token, logout } = useAuth();
  const settings = useCatalog((s) => s.settings);
  const go = (href: Href) => () => router.push(href);

  const confirmLogout = () =>
    Alert.alert('Çıkış yap', 'Hesabınızdan çıkmak istiyor musunuz?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkış yap', style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 }}>
      {token && user ? (
        <>
          <Card style={styles.profile}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.name?.[0]?.toLocaleUpperCase('tr-TR') ?? '🙂'}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={font.h2}>{user.name}</Text>
              <Text style={font.small}>{user.email}</Text>
              {user.phone ? <Text style={font.small}>{user.phone}</Text> : null}
              {user.discountPercent ? (
                <View style={{ marginTop: 4 }}>
                  <Badge label={`Size özel %${user.discountPercent} indirim`} tone="lime" icon="gift-outline" />
                </View>
              ) : null}
            </View>
          </Card>
          <Card style={{ paddingVertical: spacing.sm }}>
            <MenuItem icon="receipt-outline" label="Siparişlerim" sub="Geçmiş ve aktif siparişler" onPress={go('/orders')} />
            <View style={styles.sep} />
            <MenuItem icon="heart-outline" label="Favorilerim" sub={`${user.favorites?.length ?? 0} ürün`} onPress={go('/favorites')} />
            <View style={styles.sep} />
            <MenuItem
              icon="location-outline"
              label="Adreslerim"
              sub={`${user.addresses?.length ?? 0} kayıtlı adres`}
              onPress={go('/addresses')}
            />
          </Card>
        </>
      ) : (
        <Card style={{ gap: spacing.md, alignItems: 'center', paddingVertical: spacing.xxl }}>
          <Text style={{ fontSize: 52 }}>🧺</Text>
          <Text style={[font.h2, { textAlign: 'center' }]}>{BRAND.name}'a hoş geldiniz</Text>
          <Text style={[font.small, { textAlign: 'center' }]}>
            Giriş yaparak adreslerinizi kaydedin, siparişlerinizi takip edin ve size özel indirimlerden yararlanın.
          </Text>
          <Button title="Giriş Yap" onPress={go('/auth/login')} style={{ alignSelf: 'stretch' }} />
          <Button title="Üye Ol" variant="outline" onPress={go('/auth/register')} style={{ alignSelf: 'stretch' }} />
        </Card>
      )}

      <TrackByCode />

      <Card style={{ paddingVertical: spacing.sm }}>
        {settings?.phone ? (
          <MenuItem
            icon="call-outline"
            label="Bizi arayın"
            sub={settings.phone}
            onPress={() => Linking.openURL(`tel:${settings.phone!.replace(/[^\d+]/g, '')}`)}
          />
        ) : null}
        {settings?.whatsapp ? (
          <>
            <View style={styles.sep} />
            <MenuItem icon="logo-whatsapp" label="WhatsApp destek" sub={settings.workingHours ?? undefined} onPress={() => Linking.openURL(`https://wa.me/${settings.whatsapp}`)} />
          </>
        ) : null}
      </Card>

      {token && user ? <Button title="Çıkış Yap" variant="danger" icon="log-out-outline" onPress={confirmLogout} /> : null}

      <Pressable onPress={go('/courier')} style={styles.courierLink} hitSlop={8}>
        <Ionicons name="bicycle-outline" size={16} color={colors.muted} />
        <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>Kurye Girişi</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.leaf, fontSize: 28, fontWeight: '900' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  menuIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  sep: { height: 1, backgroundColor: colors.border },
  courierLink: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md },
});
