// Çerez onayı (KVKK Çerez Rehberi): zorunlu çerezler hariç her şey açık rıza ile yüklenir.
// Hem CookieConsent hem Analytics hem trackEvent buradan okur.

import { useSyncExternalStore } from 'react'

export const CONSENT_KEY = 'kosk-consent'
export const CONSENT_VERSION = 1
export const CONSENT_CHANGE_EVENT = 'kosk-consent-change'
export const CONSENT_OPEN_EVENT = 'kosk-consent-open'

export type Consent = {
  version: number
  date: string
  analytics: boolean
  marketing: boolean
}

export function readConsent(): Consent | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Partial<Consent>
    // Metin/kategori değişince (sürüm artınca) yeniden sorulur
    if (c.version !== CONSENT_VERSION) return null
    return { version: CONSENT_VERSION, date: String(c.date ?? ''), analytics: c.analytics === true, marketing: c.marketing === true }
  } catch {
    return null
  }
}

// useConsent önbelleği: useSyncExternalStore aynı durum için aynı nesneyi ister.
// saveConsent günceller (localStorage yazılamasa bile bu oturum için geçerli olsun).
let snapshot: Consent | null | undefined

const getSnapshot = () => {
  if (snapshot === undefined) snapshot = readConsent()
  return snapshot
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange)
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange)
}

/** Güncel rıza. Sunucuda ve hydration sırasında `undefined` (henüz bilinmiyor), kayıt yoksa `null`. */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, () => undefined)
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }): Consent {
  const consent: Consent = { version: CONSENT_VERSION, date: new Date().toISOString(), ...choice }
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent))
  } catch {
    // gizli sekme vb. — bu oturum için yine de olay yayınlanır
  }
  snapshot = consent
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_CHANGE_EVENT, { detail: consent }))
  return consent
}

export const openConsentPreferences = () => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))
