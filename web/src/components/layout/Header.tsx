import { getCategories, getSiteSettings } from '@/lib/data'

import { HeaderClient } from './HeaderClient'

export async function Header() {
  const [settings, categories] = await Promise.all([getSiteSettings(), getCategories()])
  return (
    <HeaderClient
      announcement={settings.announcement ?? ''}
      phone={settings.phone ?? ''}
      categories={categories.map((c) => ({ name: c.name, slug: c.slug ?? '', emoji: c.emoji ?? '' }))}
    />
  )
}
