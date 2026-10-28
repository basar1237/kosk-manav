import type { Payload } from 'payload'

import { DEFAULT_PRICING, type PricingSettings } from '../shared/pricing'

export async function getSettings(payload: Payload) {
  return payload.findGlobal({ slug: 'site-settings', depth: 0 })
}

export function toPricingSettings(s: Awaited<ReturnType<typeof getSettings>>): PricingSettings {
  return {
    minOrderAmount: s.minOrderAmount ?? DEFAULT_PRICING.minOrderAmount,
    freeDeliveryThreshold: s.freeDeliveryThreshold ?? DEFAULT_PRICING.freeDeliveryThreshold,
    motorDeliveryFee: s.motorDeliveryFee ?? DEFAULT_PRICING.motorDeliveryFee,
    carDeliveryFee: s.carDeliveryFee ?? DEFAULT_PRICING.carDeliveryFee,
    carFreeDeliveryThreshold: s.carFreeDeliveryThreshold ?? DEFAULT_PRICING.carFreeDeliveryThreshold,
    carWeightThresholdKg: s.carWeightThresholdKg ?? DEFAULT_PRICING.carWeightThresholdKg,
    cartTierDiscounts: (s.cartTierDiscounts ?? DEFAULT_PRICING.cartTierDiscounts).map((t) => ({
      minTotal: Number(t.minTotal),
      percent: Number(t.percent),
    })),
  }
}
