import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { Button, ErrorBanner, TextField } from '@/components/ui';
import { useCourier } from '@/store/courier';
import { colors, font, spacing } from '@/theme';

export default function CourierLoginScreen() {
  const login = useCourier((s) => s.login);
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
      router.replace('/courier');
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(/credentials|incorrect/i.test(msg) || !msg ? 'E-posta veya şifre hatalı' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: spacing.sm, marginVertical: spacing.lg }}>
          <Text style={{ fontSize: 56 }}>🛵</Text>
          <Text style={font.h1}>Kurye Girişi</Text>
          <Text style={[font.small, { textAlign: 'center' }]}>
            Sadece Köşk Manav kurye hesapları içindir. Müşteri hesabıyla giriş yapılamaz.
          </Text>
        </View>
        {error ? <ErrorBanner message={error} /> : null}
        <TextField label="Kurye e-postası" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Şifre" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />
        <Button title="Giriş Yap" size="lg" loading={loading} onPress={submit} />
        <Button title="Müşteri uygulamasına dön" variant="ghost" onPress={() => router.dismissTo('/account')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
