import { describe, expect, it } from 'vitest'
import {
  addDaysYmd,
  availableSlots,
  DEFAULT_SLOTS,
  isOpenAt,
  isOpenNow,
  parseHM,
  slotKey,
  slotLabelOf,
  turkeyParts,
  validateSlot,
  type OpeningHour,
  type ScheduleSettings,
} from '@/shared/schedule'

// Türkiye saatiyle (UTC+3) bir an üret: tr('2026-10-28', '08:00')
const tr = (ymd: string, hm: string) => new Date(`${ymd}T${hm}:00+03:00`)
const hm = (v: string) => parseHM(v)

// 2026-10-28 = Çarşamba (3), 2026-10-29 = Perşembe (4), 2026-11-01 = Pazar (0)
const WED = '2026-10-28'
const THU = '2026-10-29'

describe('parseHM', () => {
  it('parses HH:MM into minutes', () => {
    expect(parseHM('00:00')).toBe(0)
    expect(parseHM('07:30')).toBe(450)
    expect(parseHM('23:59')).toBe(1439)
    expect(parseHM('24:00')).toBe(1440)
    expect(parseHM(' 09:15 ')).toBe(555)
  })

  it('returns NaN for invalid values', () => {
    for (const v of ['', null, undefined, '7:00', '25:00', '12:60', 'abc', '12-00']) {
      expect(parseHM(v as string)).toBeNaN()
    }
  })

  // Not: regex "24:59"a kadar izin verir (24:30 → 1470). Yalnızca "24:00" anlamlıdır; zararsız ama gevşek.
  it('accepts 24:xx (loose regex)', () => {
    expect(parseHM('24:30')).toBe(1470)
  })
})

describe('turkeyParts (fixed UTC+3)', () => {
  it('converts a UTC instant to the Turkish date, weekday and minute', () => {
    expect(turkeyParts(new Date('2026-10-28T05:00:00Z'))).toEqual({ ymd: WED, day: 3, minutes: 8 * 60 })
  })

  it('rolls over to the next Turkish day after 21:00 UTC', () => {
    expect(turkeyParts(new Date('2026-10-28T21:30:00Z'))).toEqual({ ymd: THU, day: 4, minutes: 30 })
  })

  it('handles month and year boundaries', () => {
    expect(turkeyParts(new Date('2026-12-31T22:00:00Z'))).toMatchObject({ ymd: '2027-01-01', minutes: 60 })
  })

  it('has no DST (summer and winter give the same offset)', () => {
    expect(turkeyParts(new Date('2026-07-15T09:00:00Z')).minutes).toBe(12 * 60)
    expect(turkeyParts(new Date('2026-01-15T09:00:00Z')).minutes).toBe(12 * 60)
  })
})

describe('addDaysYmd / slot helpers', () => {
  it('adds days across month/year boundaries', () => {
    expect(addDaysYmd('2026-10-31', 1)).toBe('2026-11-01')
    expect(addDaysYmd('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysYmd('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDaysYmd('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('builds labels and keys', () => {
    expect(slotLabelOf({ start: '09:00', end: '12:00' })).toBe('09:00-12:00')
    expect(slotKey('2026-10-28', '09:00-12:00')).toBe('2026-10-28 09:00-12:00')
  })
})

describe('isOpenAt', () => {
  const allWeek = (open: string, close: string): OpeningHour[] =>
    [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day: String(day), open, close }))

  it('normal same-day hours: [open, close)', () => {
    const h = allWeek('09:00', '18:00')
    expect(isOpenAt(h, 3, hm('08:59'))).toBe(false)
    expect(isOpenAt(h, 3, hm('09:00'))).toBe(true)
    expect(isOpenAt(h, 3, hm('17:59'))).toBe(true)
    expect(isOpenAt(h, 3, hm('18:00'))).toBe(false)
  })

  it('past-midnight close (07:00–01:00) stays open into the next day', () => {
    const h = allWeek('07:00', '01:00')
    expect(isOpenAt(h, 3, hm('06:59'))).toBe(false)
    expect(isOpenAt(h, 3, hm('07:00'))).toBe(true)
    expect(isOpenAt(h, 3, hm('23:59'))).toBe(true)
    expect(isOpenAt(h, 4, hm('00:00'))).toBe(true)
    expect(isOpenAt(h, 4, hm('00:59'))).toBe(true)
    expect(isOpenAt(h, 4, hm('01:00'))).toBe(false)
    expect(isOpenAt(h, 4, hm('03:00'))).toBe(false)
  })

  it('past-midnight spill-over comes only from the previous day', () => {
    // Yalnızca Cumartesi (6) 07:00–02:00 açık; Pazar (0) listede yok
    const h: OpeningHour[] = [{ day: 6, open: '07:00', close: '02:00' }]
    expect(isOpenAt(h, 0, hm('01:30'))).toBe(true) // Cumartesi gecesinden sarkan
    expect(isOpenAt(h, 0, hm('02:00'))).toBe(false)
    expect(isOpenAt(h, 0, hm('12:00'))).toBe(false) // Pazar kapalı
    expect(isOpenAt(h, 1, hm('01:30'))).toBe(false) // Pazar gecesi sarkma yok
  })

  it('wraps Sunday (0) → previous day Saturday (6)', () => {
    const h: OpeningHour[] = [{ day: '6', open: '20:00', close: '03:00' }]
    expect(isOpenAt(h, 0, hm('02:59'))).toBe(true)
  })

  it('open === close means open 24 hours', () => {
    const h: OpeningHour[] = [{ day: 3, open: '00:00', close: '00:00' }]
    expect(isOpenAt(h, 3, 0)).toBe(true)
    expect(isOpenAt(h, 3, 1439)).toBe(true)
    expect(isOpenAt(h, 4, 0)).toBe(false)
  })

  it('close 24:00 means open until midnight', () => {
    const h: OpeningHour[] = [{ day: 3, open: '08:00', close: '24:00' }]
    expect(isOpenAt(h, 3, 1439)).toBe(true)
    expect(isOpenAt(h, 4, 0)).toBe(false)
  })

  it('days missing from the list are closed', () => {
    const h: OpeningHour[] = [{ day: 1, open: '09:00', close: '18:00' }]
    expect(isOpenAt(h, 1, hm('10:00'))).toBe(true)
    expect(isOpenAt(h, 2, hm('10:00'))).toBe(false)
  })

  it('accepts numeric or string day values', () => {
    expect(isOpenAt([{ day: 2, open: '09:00', close: '18:00' }], 2, hm('10:00'))).toBe(true)
    expect(isOpenAt([{ day: '2', open: '09:00', close: '18:00' }], 2, hm('10:00'))).toBe(true)
  })

  it('skips rows with invalid times', () => {
    const h: OpeningHour[] = [
      { day: 3, open: 'xx', close: '18:00' },
      { day: 3, open: '20:00', close: '22:00' },
    ]
    expect(isOpenAt(h, 3, hm('10:00'))).toBe(false)
    expect(isOpenAt(h, 3, hm('21:00'))).toBe(true)
  })

  it('falls back to the default 07:00–01:00 every day when hours are empty/missing', () => {
    for (const h of [null, undefined, []]) {
      expect(isOpenAt(h, 3, hm('06:30'))).toBe(false)
      expect(isOpenAt(h, 3, hm('07:00'))).toBe(true)
      expect(isOpenAt(h, 4, hm('00:30'))).toBe(true)
      expect(isOpenAt(h, 4, hm('01:30'))).toBe(false)
    }
  })
})

describe('isOpenNow (Turkey time)', () => {
  it('uses Turkish local time, not UTC', () => {
    // 04:30 UTC = 07:30 TR → açık (UTC'ye göre olsaydı kapalı olurdu)
    expect(isOpenNow(null, new Date('2026-10-28T04:30:00Z'))).toBe(true)
    // 03:30 UTC = 06:30 TR → kapalı
    expect(isOpenNow(null, new Date('2026-10-28T03:30:00Z'))).toBe(false)
  })

  it('is open just after midnight with a 07:00–01:00 schedule', () => {
    expect(isOpenNow(null, tr(THU, '00:30'))).toBe(true)
    expect(isOpenNow(null, tr(THU, '01:00'))).toBe(false)
    expect(isOpenNow(null, tr(THU, '06:59'))).toBe(false)
  })

  it('respects per-day hours using the Turkish weekday', () => {
    // Yalnızca Çarşamba 09:00–17:00. 2026-10-28 21:30 UTC = Perşembe 00:30 TR → kapalı
    const h: OpeningHour[] = [{ day: 3, open: '09:00', close: '17:00' }]
    expect(isOpenNow(h, tr(WED, '10:00'))).toBe(true)
    expect(isOpenNow(h, new Date('2026-10-28T21:30:00Z'))).toBe(false)
    expect(isOpenNow(h, tr(THU, '10:00'))).toBe(false)
  })
})

describe('availableSlots', () => {
  const labels = (slots: ReturnType<typeof availableSlots>) => slots.map((s) => `${s.day} ${s.label}`)

  it('lists today + tomorrow default slots early in the morning', () => {
    const slots = availableSlots(null, tr(WED, '06:00'))
    expect(slots).toHaveLength(DEFAULT_SLOTS.length * 2)
    expect(slots[0]).toEqual({
      date: WED,
      day: 'today',
      label: '09:00-12:00',
      start: '09:00',
      end: '12:00',
      remaining: 10,
    })
    expect(slots.filter((s) => s.day === 'tomorrow').every((s) => s.date === THU)).toBe(true)
    // Varsayılan son aralık 21:00-24:00 geçerlidir (24:00 = 1440)
    expect(labels(slots)).toContain('today 21:00-24:00')
  })

  it('applies the same-day cutoff (start - now >= cutoff, inclusive)', () => {
    expect(labels(availableSlots(null, tr(WED, '08:00')))).toContain('today 09:00-12:00') // tam 60 dk
    expect(labels(availableSlots(null, tr(WED, '08:01')))).not.toContain('today 09:00-12:00')
    expect(labels(availableSlots(null, tr(WED, '08:01')))[0]).toBe('today 12:00-15:00')
  })

  it('never offers a slot that has already started today', () => {
    const today = availableSlots(null, tr(WED, '13:00')).filter((s) => s.day === 'today')
    expect(today.map((s) => s.label)).toEqual(['15:00-18:00', '18:00-21:00', '21:00-24:00'])
  })

  it('uses a custom cutoff (including 0)', () => {
    expect(labels(availableSlots({ sameDayCutoffMinutes: 180 }, tr(WED, '09:00')))[0]).toBe('today 12:00-15:00')
    expect(labels(availableSlots({ sameDayCutoffMinutes: 181 }, tr(WED, '09:00')))[0]).toBe('today 15:00-18:00')
    expect(labels(availableSlots({ sameDayCutoffMinutes: 0 }, tr(WED, '09:00')))[0]).toBe('today 09:00-12:00')
  })

  it('late evening: only tomorrow is offered', () => {
    const slots = availableSlots(null, tr(WED, '22:30'))
    expect(slots.every((s) => s.day === 'tomorrow' && s.date === THU)).toBe(true)
    expect(slots).toHaveLength(DEFAULT_SLOTS.length)
  })

  it('after midnight (TR), "today" is the new calendar day even if UTC is still the previous day', () => {
    // 2026-10-28 21:30 UTC = 2026-10-29 00:30 TR
    const slots = availableSlots(null, new Date('2026-10-28T21:30:00Z'))
    expect(slots[0]).toMatchObject({ date: THU, day: 'today', label: '09:00-12:00' })
    expect(slots.at(-1)).toMatchObject({ date: '2026-10-30', day: 'tomorrow' })
  })

  it('reports remaining capacity from takenCounts and keeps full slots with remaining=0', () => {
    const taken = {
      [slotKey(WED, '12:00-15:00')]: 4,
      [slotKey(WED, '15:00-18:00')]: 10,
      [slotKey(WED, '18:00-21:00')]: 15, // aşırı dolu → 0'a kırpılır
      [slotKey(THU, '12:00-15:00')]: 1,
    }
    const slots = availableSlots(null, tr(WED, '06:00'), taken)
    const rem = (date: string, label: string) => slots.find((s) => s.date === date && s.label === label)?.remaining
    expect(rem(WED, '09:00-12:00')).toBe(10)
    expect(rem(WED, '12:00-15:00')).toBe(6)
    expect(rem(WED, '15:00-18:00')).toBe(0)
    expect(rem(WED, '18:00-21:00')).toBe(0)
    expect(rem(THU, '12:00-15:00')).toBe(9) // gün bazında ayrı sayılır
  })

  it('hides slots whose start falls while the shop is closed', () => {
    const settings: Partial<ScheduleSettings> = {
      openingHours: [
        { day: 3, open: '10:00', close: '19:00' }, // Çarşamba
        // Perşembe kapalı (listede yok)
      ],
    }
    const slots = availableSlots(settings, tr(WED, '06:00'))
    // 09:00 (kapalı), 12:00 ve 15:00 (açık), 18:00 (açık: 18:00 < 19:00), 21:00 (kapalı)
    expect(labels(slots)).toEqual(['today 12:00-15:00', 'today 15:00-18:00', 'today 18:00-21:00'])
  })

  it('sorts custom slots by start time and skips invalid ones', () => {
    const settings: Partial<ScheduleSettings> = {
      sameDayCutoffMinutes: 0,
      slots: [
        { start: '16:00', end: '18:00', capacity: 3 },
        { start: '10:00', end: '12:00', capacity: 5 },
        { start: '14:00', end: '13:00', capacity: 5 }, // bitiş < başlangıç
        { start: '12:00', end: '12:00', capacity: 5 }, // sıfır uzunluk
      ],
    }
    const slots = availableSlots(settings, tr(WED, '06:00'))
    expect(labels(slots)).toEqual(['today 10:00-12:00', 'today 16:00-18:00', 'tomorrow 10:00-12:00', 'tomorrow 16:00-18:00'])
    expect(slots[1].remaining).toBe(3)
  })

  it('skips slots with unparsable times', () => {
    const slots = availableSlots(
      { sameDayCutoffMinutes: 0, slots: [{ start: 'xx', end: '12:00', capacity: 5 }, { start: '9:00', end: '12:00', capacity: 5 }] },
      tr(WED, '06:00'),
    )
    expect(slots).toEqual([])
  })

  it('treats missing capacity as 0', () => {
    const slots = availableSlots(
      { slots: [{ start: '10:00', end: '12:00', capacity: undefined as unknown as number }] },
      tr(WED, '06:00'),
    )
    expect(slots[0].remaining).toBe(0)
  })

  it('falls back to default slots when the list is empty', () => {
    expect(availableSlots({ slots: [] }, tr(WED, '06:00'))).toHaveLength(DEFAULT_SLOTS.length * 2)
  })
})

describe('validateSlot', () => {
  const now = tr(WED, '08:00')

  it('requires a date and label', () => {
    expect(validateSlot(null, now, {}, null, '09:00-12:00')).toBe('Teslimat zamanı seçin')
    expect(validateSlot(null, now, {}, WED, '')).toBe('Teslimat zamanı seçin')
  })

  it('accepts an available slot', () => {
    expect(validateSlot(null, now, {}, WED, '09:00-12:00')).toBeNull()
    expect(validateSlot(null, now, {}, THU, '21:00-24:00')).toBeNull()
  })

  it('rejects a slot past the cutoff', () => {
    expect(validateSlot(null, tr(WED, '08:30'), {}, WED, '09:00-12:00')).toBe(
      'Seçilen teslimat saati artık geçerli değil, başka bir saat seçin',
    )
  })

  it('rejects unknown labels and dates outside today/tomorrow', () => {
    const invalid = 'Seçilen teslimat saati artık geçerli değil, başka bir saat seçin'
    expect(validateSlot(null, now, {}, WED, '10:00-11:00')).toBe(invalid)
    expect(validateSlot(null, now, {}, '2026-10-30', '09:00-12:00')).toBe(invalid)
    expect(validateSlot(null, now, {}, '2026-10-27', '09:00-12:00')).toBe(invalid)
  })

  it('rejects a full slot', () => {
    expect(validateSlot(null, now, { [slotKey(WED, '09:00-12:00')]: 10 }, WED, '09:00-12:00')).toBe(
      'Seçilen teslimat saati doldu, başka bir saat seçin',
    )
    expect(validateSlot(null, now, { [slotKey(WED, '09:00-12:00')]: 9 }, WED, '09:00-12:00')).toBeNull()
  })
})
