// Ürün arama — web ve mobil ORTAK. Türkçe karakter ve küçük yazım hatası toleranslı.
// "kar" → Karpuz, Karnabahar • "karnıbahar" → Karnabahar • "sogan" → Soğan

const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

export const normalizeTr = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (c) => TR[c] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// Levenshtein (kısa kelimeler için yeterince hızlı)
function editDistance(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]
}

/** 0 = eşleşme yok; büyük skor = daha iyi eşleşme */
export function matchScore(query: string, name: string, extra = '') {
  const q = normalizeTr(query)
  if (!q) return 0
  const n = normalizeTr(name)
  const words = `${n} ${normalizeTr(extra)}`.split(' ').filter(Boolean)
  if (n.startsWith(q)) return 100 - Math.min(n.length - q.length, 50) / 10
  if (words.some((w) => w.startsWith(q))) return 80
  if (n.includes(q)) return 60
  // Yazım hatası: sorgu kelimesini ürün kelimelerinin aynı uzunluktaki başıyla kıyasla
  const tolerance = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0
  if (tolerance && words.some((w) => editDistance(q, w.slice(0, Math.max(q.length, Math.min(w.length, q.length + 1)))) <= tolerance)) return 40
  return 0
}

export function searchProducts<T extends { name: string }>(items: T[], query: string, opts: { limit?: number; extra?: (t: T) => string } = {}) {
  return items
    .map((item) => ({ item, score: matchScore(query, item.name, opts.extra?.(item) ?? '') }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'tr'))
    .slice(0, opts.limit ?? 50)
    .map((r) => r.item)
}
