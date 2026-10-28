// Teslim sonrası değerlendirme: 1-5 yıldız + opsiyonel sorun bildirimi; telefonun son 4 hanesiyle doğrulanır (bir kez)
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ISSUE_TYPES, type IssueType } from '@shared/constants';

import { rateOrder } from '@/api/orders';
import { colors, font, spacing } from '@/theme';

import { Button, Card, Chip, TextField } from './ui';

function Stars({ value, onChange, size = 34 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={!onChange} onPress={() => onChange?.(n)} hitSlop={4} accessibilityLabel={`${n} yıldız`}>
          <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color={n <= value ? colors.sun : colors.border} />
        </Pressable>
      ))}
    </View>
  );
}

export function RateBox({ code, rated, initialRating }: { code: string; rated?: boolean; initialRating?: number | null }) {
  const [rating, setRating] = useState(initialRating ?? 0);
  const [comment, setComment] = useState('');
  const [showIssue, setShowIssue] = useState(false);
  const [issueType, setIssueType] = useState<IssueType | null>(null);
  const [issueNote, setIssueNote] = useState('');
  const [last4, setLast4] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(Boolean(rated));

  if (done) {
    return (
      <Card style={{ gap: spacing.sm, alignItems: 'center' }}>
        <Stars value={rating || initialRating || 0} size={26} />
        <Text style={[font.h3, { color: colors.forestDark }]}>Değerlendirmeniz için teşekkürler!</Text>
      </Card>
    );
  }

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await rateOrder({
        trackingCode: code,
        phoneLast4: last4,
        rating,
        comment: comment.trim() || undefined,
        issueType: showIssue && issueType ? issueType : undefined,
        issueNote: showIssue ? issueNote.trim() || undefined : undefined,
      });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gönderilemedi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: spacing.md }}>
      <Text style={font.h3}>Siparişinizi değerlendirin</Text>
      <Stars value={rating} onChange={setRating} />
      {rating > 0 ? (
        <View style={{ gap: spacing.md }}>
          <TextField placeholder="Yorumunuz (isteğe bağlı)" value={comment} onChangeText={setComment} multiline />
          <Pressable onPress={() => setShowIssue((v) => !v)} hitSlop={6} style={{ alignSelf: 'flex-start' }}>
            <Text style={styles.toggle}>{showIssue ? 'Sorun bildirmekten vazgeç' : 'Bir sorun mu vardı?'}</Text>
          </Pressable>
          {showIssue ? (
            <View style={{ gap: spacing.sm }}>
              <View style={styles.chips}>
                {(Object.entries(ISSUE_TYPES) as [IssueType, string][]).map(([value, label]) => (
                  <Chip key={value} label={label} selected={issueType === value} onPress={() => setIssueType(issueType === value ? null : value)} />
                ))}
              </View>
              <TextField placeholder="Kısaca anlatın" value={issueNote} onChangeText={setIssueNote} multiline />
            </View>
          ) : null}
          <TextField
            label="Telefon numaranızın son 4 hanesi"
            value={last4}
            onChangeText={(v) => setLast4(v.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="1234"
            error={error}
          />
          <Button title="Gönder" icon="send" loading={busy} disabled={last4.length !== 4} onPress={send} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  toggle: { color: colors.muted, fontWeight: '700', fontSize: 13, textDecorationLine: 'underline' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
