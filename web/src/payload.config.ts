import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig } from 'payload'
import { tr } from '@payloadcms/translations/languages/tr'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Banners } from './collections/Banners'
import { Categories } from './collections/Categories'
import { Coupons } from './collections/Coupons'
import { Couriers } from './collections/Couriers'
import { Customers } from './collections/Customers'
import { BulkRequests, ContactMessages } from './collections/Forms'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { Pages } from './collections/Pages'
import { Products } from './collections/Products'
import { Users } from './collections/Users'
import { CompanyInfo } from './globals/CompanyInfo'
import { SiteSettings } from './globals/SiteSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isProd = process.env.NODE_ENV === 'production'
const isVercel = process.env.VERCEL === '1'

// Canlıda gizli anahtar boşsa oturum token'ları tahmin edilebilir/geçersiz olur — sessizce açılmasın.
// Lokal geliştirmede (.env yoksa) sabit bir geliştirme anahtarıyla çalışmaya devam eder.
const PAYLOAD_SECRET = process.env.PAYLOAD_SECRET || ''
if (!PAYLOAD_SECRET && (isProd || isVercel)) {
  throw new Error('PAYLOAD_SECRET tanımlı değil. Canlı ortamda zorunludur (örn. `openssl rand -hex 32` ile üretip ortam değişkenlerine ekleyin).')
}

// Vercel'de DATABASE_URL unutulursa sessizce (salt okunur diskte) SQLite'a düşmesin
if (isVercel && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL tanımlı değil. Vercel ortamında Postgres (Neon) bağlantı adresi zorunludur.')
}

const DATABASE_URL = process.env.DATABASE_URL || 'file:./kosk-manav.db'
const isPostgres = /^postgres(ql)?:\/\//.test(DATABASE_URL)

// İzin verilen tarayıcı kökenleri (CORS + CSRF). Mobil uygulama yerel (native) olduğundan
// Origin göndermez ve JWT başlığıyla çalışır — bu listeden etkilenmez.
// - NEXT_PUBLIC_SERVER_URL: sitenin kendi adresi (yönetim paneli dahil)
// - CORS_ORIGINS: virgülle ayrılmış ek kökenler (ör. ayrı bir alan adı)
// - Vercel dağıtım adresleri (önizleme/branch): kendi dağıtımlarımız, panel orada da çalışsın
// - Geliştirmede localhost (Next 3000, Expo web 8081)
const trimOrigin = (u: string) => u.trim().replace(/\/+$/, '')
const SERVER_URL = trimOrigin(process.env.NEXT_PUBLIC_SERVER_URL || '')
const allowedOrigins = [
  ...new Set(
    [
      SERVER_URL,
      ...(process.env.CORS_ORIGINS || '').split(','),
      ...[process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean).map((h) => `https://${h}`),
      ...(isProd ? [] : ['http://localhost:3000', 'http://localhost:8081']),
    ]
      .map(trimOrigin)
      .filter(Boolean),
  ),
]

// Lokal geliştirmede SQLite (kurulum gerektirmez), Vercel'de Postgres (Neon).
const db = isPostgres
  ? postgresAdapter({ pool: { connectionString: DATABASE_URL }, push: process.env.PAYLOAD_DB_PUSH === 'true' })
  : sqliteAdapter({ client: { url: DATABASE_URL } })

// SMTP tanımlı değilse Payload e-postaları konsola yazar (geliştirme için yeterli).
const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM || process.env.SMTP_USER || 'siparis@koskmanav.com',
      defaultFromName: 'Köşk Manav',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      },
    })
  : undefined

export default buildConfig({
  serverURL: SERVER_URL,
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' — Köşk Manav Yönetim' },
    components: { beforeDashboard: ['/components/admin/OpsLinks#OpsLinks'] },
    importMap: { baseDir: path.resolve(dirname) },
  },
  i18n: { supportedLanguages: { tr }, fallbackLanguage: 'tr' },
  collections: [Orders, Products, Categories, Banners, Coupons, Pages, Media, ContactMessages, BulkRequests, Couriers, Customers, Users],
  globals: [SiteSettings, CompanyInfo],
  // CORS ve CSRF aynı listeyi kullanır (yukarıdaki allowedOrigins açıklamasına bakın)
  cors: allowedOrigins,
  csrf: allowedOrigins,
  editor: lexicalEditor(),
  secret: PAYLOAD_SECRET || 'kosk-manav-yerel-gelistirme-anahtari',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  email,
  sharp,
  plugins: [
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      // Postgres (canlı + migration üretimi) şeması token olsa da olmasa da aynı kalsın.
      // Lokal SQLite'ta kapalı: açıkken Blob devre dışıyken yerel dosya servisi 404 veriyor.
      alwaysInsertFields: isPostgres,
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
      // Aynı adlı dosyalar depoda birbirinin üzerine yazmasın
      addRandomSuffix: true,
    }),
  ],
})
