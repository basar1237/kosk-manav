// Temel UI parçaları: buton, kart, input, rozet, boş durum, bölüm başlığı.
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colors, font, radius, shadow, spacing } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
  size?: 'md' | 'lg' | 'sm';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, variant = 'primary', size = 'md', icon, loading, disabled, style }: ButtonProps) {
  const palette = {
    primary: { bg: colors.forest, fg: colors.white, border: colors.forest },
    accent: { bg: colors.leaf, fg: colors.white, border: colors.leaf },
    outline: { bg: colors.white, fg: colors.forest, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.forest, border: 'transparent' },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
  }[variant];
  const height = size === 'lg' ? 54 : size === 'sm' ? 36 : 46;
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.bg, borderColor: palette.border, height, opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 19} color={palette.fg} /> : null}
          <Text style={[styles.buttonText, { color: palette.fg, fontSize: size === 'sm' ? 13 : 15 }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type FieldProps = TextInputProps & { label?: string; error?: string | null; hint?: string };

export function TextField({ label, error, hint, style, ...rest }: FieldProps) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor="#94a39b"
        {...rest}
        style={[styles.input, rest.multiline && { height: 88, paddingTop: 12, textAlignVertical: 'top' }, error && { borderColor: colors.danger }, style]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={font.tiny}>{hint}</Text> : null}
    </View>
  );
}

export function Badge({ label, tone = 'leaf', icon }: { label: string; tone?: 'leaf' | 'forest' | 'warning' | 'danger' | 'lime'; icon?: IconName }) {
  const t = {
    leaf: { bg: colors.mint, fg: colors.leaf },
    forest: { bg: colors.forest, fg: colors.white },
    lime: { bg: colors.lime, fg: colors.forest },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={t.fg} /> : null}
      <Text style={[styles.badgeText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={font.h2}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ emoji, title, text, children }: { emoji: string; title: string; text?: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyCircle}>
        <Text style={{ fontSize: 48 }}>{emoji}</Text>
      </View>
      <Text style={[font.h2, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[font.small, { textAlign: 'center', fontSize: 14 }]}>{text}</Text> : null}
      {children}
    </View>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorBanner}>
      <Ionicons name="cloud-offline-outline" size={20} color={colors.danger} />
      <Text style={{ flex: 1, color: colors.danger, fontSize: 13 }}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={{ color: colors.danger, fontWeight: '700' }}>Tekrar dene</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({ label, value, bold, valueColor }: { label: string; value: string; bold?: boolean; valueColor?: string }) {
  return (
    <View style={styles.row}>
      <Text style={[font.body, { color: colors.textMuted }, bold && { color: colors.ink, fontWeight: '800' }]}>{label}</Text>
      <Text style={[font.body, { fontWeight: bold ? '800' : '600' }, bold && { fontSize: 18 }, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: { fontWeight: '700' },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.lg, ...shadow },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink },
  input: {
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.ink,
  },
  error: { color: colors.danger, fontSize: 12 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionAction: { color: colors.leaf, fontWeight: '700', fontSize: 14 },
  empty: { alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, gap: spacing.md, flex: 1 },
  emptyCircle: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
});
