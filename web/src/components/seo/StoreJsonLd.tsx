import { getSiteSettings } from '@/lib/data'

import { JsonLd } from './JsonLd'
import { storeJsonLd } from './site'

// Site geneli işletme kartı (GroceryStore): ad, telefon, adres, konum, çalışma saatleri.
// Ayarlar okunamazsa (ör. DB erişilemez) sayfayı bozmadan hiçbir şey basmaz.
export async function StoreJsonLd() {
  const settings = await getSiteSettings().catch(() => null)
  if (!settings) return null
  return <JsonLd data={storeJsonLd(settings)} />
}
