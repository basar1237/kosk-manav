// Payload CMS için küçük, tipli fetch istemcisi.
import type { ID, Media } from './types';

// Gerçek telefonda "localhost" telefonun kendisidir; .env'de bilgisayarın LAN IP'si verilmeli.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | number | boolean | undefined>;
  timeoutMs?: number;
};

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const qs = Object.entries(query)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
}

// Payload hata gövdeleri: { errors: [{ message }] } veya özel uç noktalarda { error, fieldErrors }
function extractError(data: unknown, status: number) {
  const d = data as { error?: string; message?: string; errors?: { message?: string }[]; fieldErrors?: Record<string, string> } | null;
  const message =
    d?.error ||
    d?.errors?.[0]?.message ||
    d?.message ||
    (status === 401 ? 'Oturum süreniz doldu, lütfen tekrar giriş yapın.' : `Sunucu hatası (${status})`);
  return new ApiError(message, status, d?.fieldErrors);
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.token) headers.Authorization = `JWT ${opts.token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Sunucuya bağlanılamadı. İnternet bağlantınızı ve sunucu adresini kontrol edin.', 0);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw extractError(data, res.status);
  return data as T;
}

// Payload "where" sorgusunu query-string anahtarlarına çevirir: { 'where[a][equals]': 'x' }
export function where(conditions: Record<string, Record<string, string | number | boolean>>) {
  const out: Record<string, string | number | boolean> = {};
  for (const [field, ops] of Object.entries(conditions)) {
    for (const [op, value] of Object.entries(ops)) out[`where[${field}][${op}]`] = value;
  }
  return out;
}

// Medya URL'leri göreli gelir (/api/media/file/...) → tam adrese çevir
export function mediaUrl(media: Media | ID | null | undefined, size: 'thumbnail' | 'card' | 'banner' | 'original' = 'card') {
  if (!media || typeof media !== 'object') return null;
  const url = (size !== 'original' ? media.sizes?.[size]?.url : null) || media.url;
  if (!url) return null;
  // Sunucu serverURL'i localhost ise mutlak URL telefonda çalışmaz → API adresine çevir
  const local = url.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)$/);
  if (local) return `${API_URL}${local[3]}`;
  return /^https?:\/\//.test(url) ? url : `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export const idOf = (v: ID | { id: ID } | null | undefined) => (v && typeof v === 'object' ? v.id : v);
