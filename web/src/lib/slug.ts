import type { Field } from 'payload'

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

export const slugify = (input: string) =>
  input
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (c) => TR_MAP[c] ?? c)
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

// Boş bırakılırsa kaynak alandan otomatik üretilen slug alanı
export const slugField = (source: string): Field => ({
  name: 'slug',
  label: 'URL (slug)',
  type: 'text',
  index: true,
  unique: true,
  admin: { position: 'sidebar', description: 'Boş bırakılırsa otomatik oluşur.' },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === 'string' && value.trim()) return slugify(value)
        const src = data?.[source]
        return typeof src === 'string' ? slugify(src) : value
      },
    ],
  },
})
