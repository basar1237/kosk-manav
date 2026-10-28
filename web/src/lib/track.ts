'use client'

import { readConsent } from './consent'

// Reklam / analitik olayları (GA4 + Meta Pixel + Clarity). Script yoksa veya rıza yoksa sessizce geçer.
type W = Window & {
  gtag?: (...args: unknown[]) => void
  fbq?: (...args: unknown[]) => void
  clarity?: (...args: unknown[]) => void
}

export function trackEvent(name: 'add_to_cart' | 'begin_checkout' | 'purchase' | 'search', params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return
  const w = window as W
  const consent = readConsent()
  try {
    if (consent?.analytics) {
      w.gtag?.('event', name, { currency: 'TRY', ...params })
      w.clarity?.('event', name)
    }
    if (consent?.marketing) {
      const fbMap = { add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase', search: 'Search' } as const
      w.fbq?.('track', fbMap[name], { currency: 'TRY', ...params })
    }
  } catch {
    // analitik hatası alışverişi bozmasın
  }
}
