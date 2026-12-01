// Lokal SQLite veritabanı yedeği. Yalnızca file: ile başlayan (lokal) veritabanlarında çalışır.
// Uzak veritabanına (Postgres vb.) bağlantı tespit edilirse hiçbir şey yapmadan çıkar.
// Kullanım: pnpm db:backup  →  backups/kosk-manav-<zaman>.db

import 'dotenv/config'
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const url = process.env.DATABASE_URL || 'file:./kosk-manav.db'

if (!url.startsWith('file:')) {
  console.error('Uzak veritabanı tespit edildi. Güvenlik gereği yedek alınmadı. Yedekleme için hosting sağlayıcının yedek özelliğini kullanın.')
  process.exit(1)
}

const dbPath = resolve(process.cwd(), url.slice('file:'.length))
if (!existsSync(dbPath)) {
  console.error(`Veritabanı dosyası bulunamadı: ${dbPath}`)
  process.exit(1)
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const dir = join(process.cwd(), 'backups')
mkdirSync(dir, { recursive: true })
const target = join(dir, `kosk-manav-${stamp}.db`)
copyFileSync(dbPath, target)

if (existsSync(`${dbPath}-wal`)) {
  console.warn('Uyarı: WAL dosyası mevcut. Yedek tutarlılığı için uygulamayı kapatıp yeniden alın.')
}

console.log(`Yedek alındı: ${target}`)
