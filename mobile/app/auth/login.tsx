import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { Button, ErrorBanner, TextField } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { colors, font, spacing } from '@/theme';

export default function LoginScreen() {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) return setError('E-posta ve şifre gerekli');
    setLoading(true);
    try {
      await login(email, password);
      router.back();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(/credentials|incorrect|hatalı/i.test(msg) || !msg ? 'E-posta veya şifre hatalı' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: spacing.sm, marginVertical: spacing.lg }}>
          <Text style={{ fontSize: 56 }}>🥕</Text>
          <Text style={font.h1}>Tekrar hoş geldiniz</Text>
          <Text style={font.small}>Müşteri hesabınızla giriş yapın</Text>
        </View>
        {error ? <ErrorBanner message={error} /> : null}
        <TextField label="E-posta" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <TextField label="Şifre" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={submit} />
        <Button title="Giriş Yap" size="lg" loading={loading} onPress={submit} />
        <Pressable onPress={() => router.replace('/auth/register')} style={{ alignItems: 'center', padding: spacing.sm }}>
          <Text style={font.small}>
            Hesabınız yok mu? <Text style={{ color: colors.leaf, fontWeight: '800' }}>Üye olun</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
