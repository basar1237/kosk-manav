import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { API_URL, ApiError } from '@/api/client';
import { Button, ErrorBanner, TextField } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { colors, font, spacing } from '@/theme';
import { phoneDigits } from '@/utils/format';

export default function RegisterScreen() {
  const register = useAuth((s) => s.register);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [kvkk, setKvkk] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Ad soyad gerekli';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Geçerli bir e-posta girin';
    if (phoneDigits(form.phone).length !== 10) e.phone = 'Geçerli bir cep telefonu girin';
    if (form.password.length < 8) e.password = 'Şifre en az 8 karakter olmalı';
    if (!kvkk) e.kvkk = 'Devam etmek için KVKK Aydınlatma Metni’ni onaylamalısınız';
    setErrors(e);
    setError(null);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await register({ ...form, phone: `0${phoneDigits(form.phone)}`, marketingConsent });
      router.back();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kayıt başarısız';
      setError(err instanceof ApiError && /email|unique|already/i.test(msg) ? 'Bu e-posta ile kayıtlı bir hesap var' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: spacing.sm, marginVertical: spacing.md }}>
          <Text style={{ fontSize: 56 }}>🍎</Text>
          <Text style={font.h1}>Üye olun</Text>
          <Text style={[font.small, { textAlign: 'center' }]}>Adreslerinizi kaydedin, siparişlerinizi kolayca takip edin.</Text>
        </View>
        {error ? <ErrorBanner message={error} /> : null}
        <TextField label="Ad Soyad" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
        <TextField label="E-posta" value={form.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Cep telefonu" value={form.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" placeholder="05xx xxx xx xx" />
        <TextField label="Şifre" value={form.password} onChangeText={set('password')} error={errors.password} secureTextEntry hint="En az 8 karakter" />
        <View style={{ gap: spacing.md }}>
          <ConsentCheck checked={kvkk} onToggle={() => setKvkk((v) => !v)} error={errors.kvkk}>
            <Text
              style={{ color: colors.leaf, fontWeight: '800' }}
              onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/sayfa/gizlilik`).catch(() => undefined)}>
              KVKK Aydınlatma Metni
            </Text>
            ’ni okudum, kişisel verilerimin işlenmesini kabul ediyorum.
          </ConsentCheck>
          <ConsentCheck checked={marketingConsent} onToggle={() => setMarketingConsent((v) => !v)}>
            Kampanya ve indirimlerden SMS / e-posta ile haberdar olmak istiyorum.
          </ConsentCheck>
        </View>
        <Button title="Üye Ol" size="lg" loading={loading} onPress={submit} />
        <Pressable onPress={() => router.replace('/auth/login')} style={{ alignItems: 'center', padding: spacing.sm }}>
          <Text style={font.small}>
            Zaten üye misiniz? <Text style={{ color: colors.leaf, fontWeight: '800' }}>Giriş yapın</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ConsentCheck({ checked, onToggle, error, children }: { checked: boolean; onToggle: () => void; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={error ? colors.danger : colors.leaf} />
        <Text style={[font.small, { flex: 1, color: colors.ink }]}>{children}</Text>
      </Pressable>
      {error ? <Text style={{ color: colors.danger, fontSize: 12, marginLeft: 30 }}>{error}</Text> : null}
    </View>
  );
}
