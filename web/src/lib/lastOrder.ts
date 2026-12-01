'use client'

// Son verilen siparişin takip kodu tarayıcıda saklanır → sitede gezinirken "Siparişin yolda"
// çubuğu gösterilir. Kişisel veri değildir (takip kodu rastgeledir); 24 saat sonra unutulur.
const KEY = 'km-last-order'
const MAX_AGE_MS = 24 * 60 * 60 * 1000

export type LastOrder = { code: string; at: number }

export function saveLastOrder(code: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() } satisfies LastOrder))
  } catch {
    // gizli sekme / depolama kapalı → çubuk gösterilmez, sorun değil
  }
}

export function readLastOrder(): LastOrder | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as LastOrder | null
    if (!v?.code || Date.now() - v.at > MAX_AGE_MS) return null
    return v
  } catch {
    return null
  }
}

export function forgetLastOrder() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // yok say
  }
}
