import type { Category } from '@/payload-types'
import { getCategories, getProducts, getSiteSettings, mediaUrl } from '@/lib/data'
import { toPricingSettings, toScheduleSettings } from '@/lib/settings'

import { HeaderClient } from './HeaderClient'

export async function Header() {
  const [settings, categories, products] = await Promise.all([getSiteSettings(), getCategories(), getProducts({ limit: 500 })])
  // Arama önerileri için hafif ürün listesi (isim + küçük görsel)
  const searchItems = products.map((p) => ({
    name: p.name,
    slug: p.slug ?? String(p.id),
    price: p.price,
    unit: p.unit,
    image: mediaUrl(p.images?.[0], 'thumbnail'),
    emoji: p.emoji ?? null,
    category: typeof p.category === 'object' ? (p.category as Category).name : '',
  }))
  return (
    <HeaderClient
      announcement={settings.announcement ?? ''}
      phone={settings.phone ?? ''}
      etaMinutes={settings.avgDeliveryMinutes ?? 40}
      openingHours={toScheduleSettings(settings).openingHours}
      pricing={toPricingSettings(settings)}
      categories={categories.map((c) => ({ name: c.name, slug: c.slug ?? '', emoji: c.emoji ?? '', image: mediaUrl(c.image, 'thumbnail') }))}
      searchItems={searchItems}
    />
  )
}
