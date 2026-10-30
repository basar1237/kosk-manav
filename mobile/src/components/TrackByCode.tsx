import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { isOrderNumber } from '@shared/constants';

import { trackOrder } from '@/api/orders';
import { font, spacing } from '@/theme';

import { Button, Card, TextField } from './ui';

// Takip kodu / sipariş no ile misafir takibi. Sipariş no tahmin edilebilir → telefonun son 4 hanesiyle doğrulanır;
// takip ekranı her zaman takip koduyla açılır.
export function TrackByCode() {
  const [code, setCode] = useState('');
  const [last4, setLast4] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = code.trim().toUpperCase();
  const byOrderNumber = isOrderNumber(clean);

  const submit = async () => {
    if (!byOrderNumber) return router.push({ pathname: '/track/[code]', params: { code: clean } });
    setBusy(true);
    setError(null);
    try {
      const info = await trackOrder(clean, last4);
      router.push({ pathname: '/track/[code]', params: { code: info.trackingCode } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sipariş bulunamadı');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: spacing.md }}>
      <Text style={font.h3}>Sipariş takip</Text>
      <TextField value={code} onChangeText={setCode} placeholder="Takip kodu veya sipariş no" autoCapitalize="characters" autoCorrect={false} />
      {byOrderNumber ? (
        <TextField
          value={last4}
          onChangeText={(v) => setLast4(v.replace(/\D/g, '').slice(0, 4))}
          placeholder="Telefonunuzun son 4 hanesi"
          keyboardType="number-pad"
          maxLength={4}
          error={error}
          hint="Sipariş numarasıyla takipte güvenlik için istenir."
        />
      ) : null}
      <Button
        title="Takip Et"
        icon="navigate-outline"
        variant="accent"
        loading={busy}
        disabled={clean.length < 4 || (byOrderNumber && last4.length !== 4)}
        onPress={() => void submit()}
      />
    </Card>
  );
}
