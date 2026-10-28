import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { font, spacing } from '@/theme';

import { Button, Card, TextField } from './ui';

// Takip kodu / sipariş no ile misafir takibi
export function TrackByCode() {
  const [code, setCode] = useState('');
  return (
    <Card style={{ gap: spacing.md }}>
      <Text style={font.h3}>Sipariş takip</Text>
      <TextField value={code} onChangeText={setCode} placeholder="Takip kodu veya sipariş no" autoCapitalize="characters" autoCorrect={false} />
      <Button
        title="Takip Et"
        icon="navigate-outline"
        variant="accent"
        disabled={code.trim().length < 4}
        onPress={() => router.push({ pathname: '/track/[code]', params: { code: code.trim().toUpperCase() } })}
      />
    </Card>
  );
}
