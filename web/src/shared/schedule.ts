// Çalışma saatleri ve randevulu teslimat aralıkları — saf TypeScript (web + mobil ortak).
// Tüm hesaplar TÜRKİYE saatiyle yapılır: sunucu (Vercel) UTC'de çalışır.
// Türkiye 2016'dan beri yaz/kış saati uygulamıyor → sabit UTC+3. Intl/timeZone desteğine
// (Hermes vb.) bağımlı kalmamak için ofset doğrudan uygulanır.

export const TR_UTC_OFFSET_MINUTES = 180

export type OpeningHour = { day: number | string; open: string; close: string }
export type DeliverySlotConfig = { start: string; end: string; capacity: number }
export type ScheduleSettings = {
  openingHours: OpeningHour[]
  slots: DeliverySlotConfig[]
  sameDayCutoffMinutes: number
}

export type AvailableSlot = {
  date: string // YYYY-MM-DD (Türkiye)
  day: 'today' | 'tomorrow'
  label: string // "09:00-12:00" — siparişte slotLabel olarak saklanır
  start: string
  end: string
  remaining: number
}

export const DEFAULT_OPENING_HOURS: OpeningHour[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day: String(day), open: '07:00', close: '01:00' }))

export const DEFAULT_SLOTS: DeliverySlotConfig[] = [
  { start: '09:00', end: '12:00', capacity: 10 },
  { start: '12:00', end: '15:00', capacity: 10 },
  { start: '15:00', end: '18:00', capacity: 10 },
  { start: '18:00', end: '21:00', capacity: 10 },
  { start: '21:00', end: '24:00', capacity: 10 },
]

export const DEFAULT_SAME_DAY_CUTOFF_MINUTES = 60

export const DEFAULT_SCHEDULE: ScheduleSettings = {
  openingHours: DEFAULT_OPENING_HOURS,
  slots: DEFAULT_SLOTS,
  sameDayCutoffMinutes: DEFAULT_SAME_DAY_CUTOFF_MINUTES,
}

export const HHMM_RE = /^([01]\d|2[0-4]):[0-5]\d$/

/** "07:30" → 450 dk. Geçersizse NaN. */
export function parseHM(v: string | null | undefined): number {
  if (!v || !HHMM_RE.test(v.trim())) return NaN
  const [h, m] = v.trim().split(':').map(Number)
  return h * 60 + m
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Verilen anın Türkiye'deki tarihi, haftanın günü ve gece yarısından beri geçen dakikası */
export function turkeyParts(now: Date) {
  const t = new Date(now.getTime() + TR_UTC_OFFSET_MINUTES * 60_000)
  return {
    ymd: `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`,
    day: t.getUTCDay(),
    minutes: t.getUTCHours() * 60 + t.getUTCMinutes(),
  }
}

export function addDaysYmd(ymd: string, n: number) {
  const d = new Date(`${ymd}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const slotLabelOf = (s: { start: string; end: string }) => `${s.start}-${s.end}`
export const slotKey = (date: string, label: string) => `${date} ${label}`

const hoursOrDefault = (h: OpeningHour[] | null | undefined) => (h && h.length ? h : DEFAULT_OPENING_HOURS)

/**
 * Belirli gün + dakikada dükkân açık mı?
 * Kapanış açılıştan erkense (07:00–01:00) gece yarısını geçer → ertesi günün ilk saatleri de açık sayılır.
 * Açılış = kapanış ise 24 saat açık. Listede olmayan gün kapalıdır.
 */
export function isOpenAt(openingHours: OpeningHour[] | null | undefined, day: number, minute: number) {
  const hours = hoursOrDefault(openingHours)
  const prevDay = (day + 6) % 7
  for (const h of hours) {
    const d = Number(h.day)
    const open = parseHM(h.open)
    const close = parseHM(h.close)
    if (Number.isNaN(open) || Number.isNaN(close)) continue
    if (d === day) {
      if (open === close) return true
      if (close > open ? minute >= open && minute < close : minute >= open) return true
    }
    // Dünden sarkan gece saatleri
    if (d === prevDay && close < open && minute < close) return true
  }
  return false
}

export function isOpenNow(openingHours: OpeningHour[] | null | undefined, now: Date = new Date()) {
  const { day, minutes } = turkeyParts(now)
  return isOpenAt(openingHours, day, minutes)
}

/**
 * Bugün + yarın için randevu aralıkları.
 * Bugünkü aralık, başlangıcına en az `sameDayCutoffMinutes` varsa seçilebilir.
 * Dükkânın o saatte kapalı olduğu aralıklar listelenmez. Dolu aralıklar remaining=0 ile döner.
 * takenCounts anahtarı: slotKey(date, label)
 */
export function availableSlots(settings: Partial<ScheduleSettings> | null | undefined, now: Date, takenCounts: Record<string, number> = {}): AvailableSlot[] {
  const slots = settings?.slots?.length ? settings.slots : DEFAULT_SLOTS
  const cutoff = Number(settings?.sameDayCutoffMinutes ?? DEFAULT_SAME_DAY_CUTOFF_MINUTES)
  const { ymd, day, minutes } = turkeyParts(now)
  const out: AvailableSlot[] = []
  for (const offset of [0, 1] as const) {
    const date = offset === 0 ? ymd : addDaysYmd(ymd, 1)
    const weekday = (day + offset) % 7
    const sorted = [...slots].sort((a, b) => parseHM(a.start) - parseHM(b.start))
    for (const s of sorted) {
      const start = parseHM(s.start)
      const end = parseHM(s.end)
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start) continue
      if (offset === 0 && start - minutes < cutoff) continue
      if (!isOpenAt(settings?.openingHours, weekday, start)) continue
      const label = slotLabelOf(s)
      const taken = takenCounts[slotKey(date, label)] ?? 0
      out.push({ date, day: offset === 0 ? 'today' : 'tomorrow', label, start: s.start, end: s.end, remaining: Math.max(0, Number(s.capacity ?? 0) - taken) })
    }
  }
  return out
}

/** Sunucu doğrulaması: seçilen aralık hâlâ geçerli ve boş mu? Hata metni ya da null döner. */
export function validateSlot(
  settings: Partial<ScheduleSettings> | null | undefined,
  now: Date,
  takenCounts: Record<string, number>,
  date: string | null | undefined,
  label: string | null | undefined,
): string | null {
  if (!date || !label) return 'Teslimat zamanı seçin'
  const slot = availableSlots(settings, now, takenCounts).find((s) => s.date === date && s.label === label)
  if (!slot) return 'Seçilen teslimat saati artık geçerli değil, başka bir saat seçin'
  if (slot.remaining <= 0) return 'Seçilen teslimat saati doldu, başka bir saat seçin'
  return null
}
