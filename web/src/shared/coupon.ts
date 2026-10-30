// Kupon kodu — web, mobil ve sunucu ORTAK. Türkçe klavyede büyük "i" → "İ" olduğu için
// "hoşgeldin", "HOSGELDİN", "HOŞGELDIN" hepsi "HOSGELDIN" olur.

const TR_UPPER: Record<string, string> = { İ: 'I', Ş: 'S', Ğ: 'G', Ü: 'U', Ö: 'O', Ç: 'C' }

export const normalizeCouponCode = (s: string) =>
  s
    .toLocaleUpperCase('tr-TR')
    .replace(/[İŞĞÜÖÇ]/g, (c) => TR_UPPER[c] ?? c)
    .replace(/\s+/g, '')
