import { describe, expect, it } from 'vitest'

import { normalizeCouponCode } from './coupon'

describe('normalizeCouponCode', () => {
  it('maps Turkish letters and case to the stored ASCII code', () => {
    for (const s of ['HOSGELDIN', 'hosgeldin', 'HOSGELDİN', 'HOŞGELDİN', 'HOŞGELDIN', 'hoşgeldin', 'HoşGeldın']) {
      expect(normalizeCouponCode(s)).toBe('HOSGELDIN')
    }
  })

  it('maps ğ ü ö ç and strips whitespace', () => {
    expect(normalizeCouponCode(' yağmur üzüm ')).toBe('YAGMURUZUM')
    expect(normalizeCouponCode('çök 10')).toBe('COK10')
  })

  it('keeps digits and punctuation', () => {
    expect(normalizeCouponCode('yaz-2026')).toBe('YAZ-2026')
  })
})
