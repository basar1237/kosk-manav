import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DEFAULT_NEIGHBORHOODS } from '@shared/constants';

import type { Address } from '@/api/types';
import { NeighborhoodPicker } from '@/components/NeighborhoodPicker';
import { Button, Card, EmptyState, ErrorBanner, TextField } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { useCatalog } from '@/store/catalog';
import { colors, font, radius, spacing } from '@/theme';

const EMPTY: Address = { title: '', neighborhood: '', address: '', directions: '' };

export default function AddressesScreen() {
  const { user, saveAddresses } = useAuth();
  const settings = useCatalog((s) => s.settings);
  const neighborhoods = useMemo(
    () => (settings?.neighborhoods?.length ? settings.neighborhoods.map((n) => n.name) : DEFAULT_NEIGHBORHOODS),
    [settings],
  );
  const [draft, setDraft] = useState<Address | null>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <EmptyState emoji="📍" title="Giriş yapın" text="Adreslerinizi kaydetmek için giriş yapmalısınız.">
        <Button title="Giriş Yap" onPress={() => router.push('/auth/login')} />
      </EmptyState>
    );
  }
  const addresses = user.addresses ?? [];

  const persist = async (next: Address[]) => {
    setSaving(true);
    setError(null);
    try {
      await saveAddresses(next);
      setDraft(null);
      setEditIndex(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Adres kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = () => {
    if (!draft) return;
    if (!draft.title.trim() || !draft.neighborhood || draft.address.trim().length < 10) {
      setError('Başlık, mahalle ve detaylı açık adres (en az 10 karakter) gerekli.');
      return;
    }
    const clean = { ...draft, title: draft.title.trim(), address: draft.address.trim(), directions: draft.directions?.trim() || null };
    const next = editIndex === null ? [...addresses, clean] : addresses.map((a, i) => (i === editIndex ? clean : a));
    void persist(next);
  };

  const remove = (i: number) =>
    Alert.alert('Adresi sil', `"${addresses[i].title}" adresi silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void persist(addresses.filter((_, j) => j !== i)) },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl * 2 }} keyboardShouldPersistTaps="handled">
        {error ? <ErrorBanner message={error} /> : null}
        {addresses.map((a, i) => (
          <Card key={a.id ?? i} style={styles.addr}>
            <View style={styles.icon}>
              <Ionicons name="home-outline" size={20} color={colors.forest} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={font.h3}>{a.title}</Text>
              <Text style={font.small}>
                {a.neighborhood} Mah. {a.address}
              </Text>
              {a.directions ? <Text style={font.tiny}>Tarif: {a.directions}</Text> : null}
            </View>
            <View style={{ gap: spacing.md }}>
              <Pressable hitSlop={8} onPress={() => { setDraft({ ...a, directions: a.directions ?? '' }); setEditIndex(i); }}>
                <Ionicons name="create-outline" size={20} color={colors.leaf} />
              </Pressable>
              <Pressable hitSlop={8} onPress={() => remove(i)}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
            </View>
          </Card>
        ))}
        {!addresses.length && !draft ? <Text style={[font.small, { textAlign: 'center', marginVertical: spacing.lg }]}>Henüz kayıtlı adresiniz yok.</Text> : null}

        {draft ? (
          <Card style={{ gap: spacing.md }}>
            <Text style={font.h3}>{editIndex === null ? 'Yeni adres' : 'Adresi düzenle'}</Text>
            <TextField label="Başlık" placeholder="Ev, İş…" value={draft.title} onChangeText={(v) => setDraft({ ...draft, title: v })} />
            <NeighborhoodPicker value={draft.neighborhood} options={neighborhoods} onChange={(v) => setDraft({ ...draft, neighborhood: v })} />
            <TextField
              label="Açık adres"
              multiline
              placeholder="Cadde, sokak, bina no, daire"
              value={draft.address}
              onChangeText={(v) => setDraft({ ...draft, address: v })}
            />
            <TextField label="Adres tarifi (isteğe bağlı)" value={draft.directions ?? ''} onChangeText={(v) => setDraft({ ...draft, directions: v })} />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button title="Vazgeç" variant="outline" onPress={() => { setDraft(null); setEditIndex(null); setError(null); }} style={{ flex: 1 }} />
              <Button title="Kaydet" loading={saving} onPress={saveDraft} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Pressable style={styles.add} onPress={() => { setDraft({ ...EMPTY }); setEditIndex(null); }}>
            <Ionicons name="add-circle-outline" size={22} color={colors.leaf} />
            <Text style={{ color: colors.leaf, fontWeight: '800' }}>Yeni adres ekle</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  addr: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  icon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  add: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.leaf,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
  },
});
