import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { Button, ErrorBanner, TextField } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { colors, font, spacing } from '@/theme';
import { phoneDigits } from '@/utils/format';

export default function RegisterScreen() {
  const register = useAuth((s) => s.register);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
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
    setErrors(e);
    setError(null);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await register({ ...form, phone: `0${phoneDigits(form.phone)}` });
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
