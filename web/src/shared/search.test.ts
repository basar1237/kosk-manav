import { describe, expect, it } from 'vitest'
import { matchScore, normalizeTr, searchProducts } from '@/shared/search'

describe('normalizeTr', () => {
  it('lowercases with Turkish rules (I → ı → i, İ → i)', () => {
    expect(normalizeTr('ISPANAK')).toBe('ispanak')
    expect(normalizeTr('İNCİR')).toBe('incir')
    expect(normalizeTr('KIRMIZI')).toBe('kirmizi')
  })

  it('folds Turkish letters to ASCII', () => {
    expect(normalizeTr('çğıöşü ÇĞIÖŞÜ')).toBe('cgiosu cgiosu')
    expect(normalizeTr('Soğan')).toBe('sogan')
    expect(normalizeTr('Şeftali')).toBe('seftali')
    expect(normalizeTr('Üzüm')).toBe('uzum')
    expect(normalizeTr('Çağla')).toBe('cagla')
    expect(normalizeTr('Kâğıt Hâlâ')).toBe('kagit hala')
  })

  it('strips other diacritics via NFKD', () => {
    expect(normalizeTr('Crème brûlée')).toBe('creme brulee')
  })

  it('turns punctuation into single spaces and trims', () => {
    expect(normalizeTr('  Elma-Amasya!!  (1 kg) ')).toBe('elma amasya 1 kg')
    expect(normalizeTr('...')).toBe('')
  })
})

describe('matchScore', () => {
  it('returns 0 for an empty / punctuation-only query', () => {
    expect(matchScore('', 'Elma')).toBe(0)
    expect(matchScore('   ', 'Elma')).toBe(0)
    expect(matchScore('!!', 'Elma')).toBe(0)
  })

  it('is Turkish-character insensitive in both directions', () => {
    expect(matchScore('sogan', 'Soğan')).toBe(100)
    expect(matchScore('SOĞAN', 'sogan')).toBe(100)
    expect(matchScore('ispanak', 'Ispanak')).toBe(100)
    expect(matchScore('ıspanak', 'İspanak')).toBe(100)
    expect(matchScore('cilek', 'Çilek')).toBe(100)
    expect(matchScore('üzüm', 'Uzum')).toBe(100)
  })

  it('name prefix scores highest, shorter names first', () => {
    expect(matchScore('kar', 'Karpuz')).toBeCloseTo(99.7)
    expect(matchScore('kar', 'Karnabahar')).toBeCloseTo(99.3)
    expect(matchScore('kar', 'Karpuz')).toBeGreaterThan(matchScore('kar', 'Karnabahar'))
  })

  it('prefix penalty is capped at 5 points', () => {
    expect(matchScore('a', 'a' + 'x'.repeat(200))).toBe(95)
  })

  it('word prefix scores 80, substring 60', () => {
    expect(matchScore('biber', 'Kırmızı Biber')).toBe(80)
    expect(matchScore('mizi', 'Kırmızı Biber')).toBe(60)
  })

  it('matches extra text (e.g. category) by word prefix', () => {
    expect(matchScore('meyve', 'Elma', 'Meyveler')).toBe(80)
    expect(matchScore('meyve', 'Elma')).toBe(0)
  })

  it('tolerates one typo for 4–6 letter queries', () => {
    expect(matchScore('domatez', 'Domates')).toBe(40) // 7 harf → tolerans 2
    expect(matchScore('elme', 'Elma')).toBe(40)
    expect(matchScore('sogam', 'Soğan')).toBe(40)
  })

  it('tolerates two typos for 7+ letter queries', () => {
    expect(matchScore('karnıbahar', 'Karnabahar')).toBe(40)
    expect(matchScore('domatse', 'Domates')).toBe(40) // yer değiştirme = 2 düzenleme
    expect(matchScore('patlicam', 'Patlıcan')).toBe(40)
  })

  it('has no typo tolerance for queries shorter than 4 letters', () => {
    expect(matchScore('elm', 'Elma')).toBeGreaterThan(90) // önek
    expect(matchScore('elx', 'Elma')).toBe(0)
  })

  it('a transposition in a 4–6 letter query is 2 edits and does not match', () => {
    expect(matchScore('elam', 'Elma')).toBe(0)
  })

  it('does not match unrelated words', () => {
    expect(matchScore('muz', 'Elma')).toBe(0)
    expect(matchScore('portakal', 'Patates')).toBe(0)
  })

  // Not (sınırlama, hata değil): çok kelimeli sorgu sıra bağımsız değil.
  it('multi-word queries must keep word order', () => {
    expect(matchScore('kirmizi biber', 'Kırmızı Biber')).toBe(100)
    expect(matchScore('biber kirmizi', 'Kırmızı Biber')).toBe(0)
  })
})

describe('searchProducts', () => {
  const products = [
    { name: 'Karnabahar', category: 'Sebze' },
    { name: 'Karpuz', category: 'Meyve' },
    { name: 'Kırmızı Biber', category: 'Sebze' },
    { name: 'Soğan', category: 'Sebze' },
    { name: 'Şeftali', category: 'Meyve' },
    { name: 'Elma', category: 'Meyve' },
    { name: 'Çilek', category: 'Meyve' },
    { name: 'Yeşil Biber', category: 'Sebze' },
  ]
  const names = (r: { name: string }[]) => r.map((p) => p.name)

  it('ranks prefix matches first and shorter names first', () => {
    expect(names(searchProducts(products, 'kar'))).toEqual(['Karpuz', 'Karnabahar'])
  })

  it('finds by Turkish-insensitive query', () => {
    expect(names(searchProducts(products, 'sogan'))).toEqual(['Soğan'])
    expect(names(searchProducts(products, 'SEFTALI'))).toEqual(['Şeftali'])
    expect(names(searchProducts(products, 'cilek'))).toEqual(['Çilek'])
  })

  it('finds typo queries', () => {
    expect(names(searchProducts(products, 'karnıbahar'))).toEqual(['Karnabahar'])
  })

  it('sorts equal scores alphabetically with Turkish collation', () => {
    expect(names(searchProducts(products, 'biber'))).toEqual(['Kırmızı Biber', 'Yeşil Biber'])
  })

  it('searches extra fields when provided', () => {
    const r = searchProducts(products, 'meyve', { extra: (p) => p.category })
    expect(names(r)).toEqual(['Çilek', 'Elma', 'Karpuz', 'Şeftali'])
    expect(searchProducts(products, 'meyve')).toEqual([])
  })

  it('respects the limit (default 50)', () => {
    expect(searchProducts(products, 'meyve', { extra: (p) => p.category, limit: 2 })).toHaveLength(2)
    const many = Array.from({ length: 60 }, (_, i) => ({ name: `Elma ${i}` }))
    expect(searchProducts(many, 'elma')).toHaveLength(50)
  })

  it('returns nothing for an empty query and does not mutate input', () => {
    const copy = [...products]
    expect(searchProducts(products, '')).toEqual([])
    expect(products).toEqual(copy)
  })

  it('returns the original item objects', () => {
    const [first] = searchProducts(products, 'elma')
    expect(first).toBe(products[5])
  })
})
