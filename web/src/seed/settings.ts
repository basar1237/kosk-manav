// Mevcut veritabanında site ayarlarını günceller (çalışma saati, duyuru). `pnpm payload run src/seed/settings.ts`
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
await payload.updateGlobal({
  slug: 'site-settings',
  data: {
    workingHours: 'Her gün 07:00 – 01:00',
    announcement: '🛵 750₺ üzeri ücretsiz teslimat • Kapıda nakit veya kart',
  },
})
payload.logger.info('[settings] güncellendi ✅')
process.exit(0)
