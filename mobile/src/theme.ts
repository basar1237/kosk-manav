// Tema: renkler web ile ortak sabitlerden (web/src/shared/constants.ts) gelir.
import { COLORS } from '@shared/constants';

export const colors = {
  ...COLORS,
  primary: COLORS.forest,
  accent: COLORS.leaf,
  background: COLORS.white,
  canvas: '#f5f8f6',
  surface: COLORS.mint,
  border: '#e6ece8',
  text: COLORS.ink,
  textMuted: COLORS.muted,
  success: COLORS.leaf,
  dangerSoft: '#fff0f0',
  warningSoft: '#fff4e6',
  overlay: 'rgba(29, 43, 35, 0.35)',
  // yazı için yumuşak yeşil tonlar
  greenText: COLORS.forestDark,
  // vurgu tonları (web: --km-tomato / --km-sun)
  tomatoSoft: '#fff1e8',
  sunSoft: '#fff8d6',
  sunText: '#3a2c00',
  placeholder: '#94a39b',
  inactive: '#9aaca2',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const font = {
  h1: { fontSize: 26, fontWeight: '800' as const, color: COLORS.ink },
  h2: { fontSize: 20, fontWeight: '800' as const, color: COLORS.ink },
  h3: { fontSize: 16, fontWeight: '700' as const, color: COLORS.ink },
  body: { fontSize: 15, color: COLORS.ink },
  small: { fontSize: 13, color: COLORS.muted },
  tiny: { fontSize: 11, color: COLORS.muted },
};

export const shadow = {
  shadowColor: COLORS.ink,
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

// Ürün kartı / kategori kutusu: beyaz zemin üzerinde yumuşak gölge
export const softShadow = {
  shadowColor: COLORS.ink,
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

// Emoji kartları için yumuşak pastel zeminler (görsel yoksa)
const TILE_COLORS = ['#e9f7ef', '#fff4e6', '#fff0f6', '#f3f0ff', '#e7f5ff', '#fff9db', '#ebfbee'];
export function tileColor(seed: string | number | null | undefined) {
  const s = String(seed ?? '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TILE_COLORS[h % TILE_COLORS.length];
}

// CMS'ten gelen koyu banner renklerini açık temaya çevirmek için parlaklık ölçümü
export function isDarkColor(hex: string | null | undefined) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
}
