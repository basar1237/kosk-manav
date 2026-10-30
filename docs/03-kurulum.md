# 03 — Lokal Kurulum

## Gereksinimler

- **Node.js** 22.23.4 veya üstü, ya da 24.22.1 veya üstü (`web/package.json` → `engines`)
- **pnpm** 9, 10 veya 11 (`corepack enable` ile ya da `npm i -g pnpm` ile kurulur)
- Veritabanı kurmanız **gerekmez**. Lokalde SQLite dosyası (`web/kosk-manav.db`) kendiliğinden oluşur.

## Adımlar

```bash
cd web
pnpm install
cp .env.example .env
```

`.env` dosyasında en azından şunu düzenleyin:

```env
PAYLOAD_SECRET=buraya-en-az-32-karakter-rastgele-bir-deger
```

Rastgele değer üretmek için: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Ardından:

```bash
pnpm seed    # örnek veri ve demo hesaplar (tekrar çalıştırmak güvenlidir, var olan kayıtları atlar)
pnpm dev     # http://localhost:3000  ve  http://localhost:3000/admin
```

## Ortam değişkenleri (`web/.env.example`)

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| `DATABASE_URL` | Evet | Lokal: `file:./kosk-manav.db`. Vercel: Neon bağlantısı (`postgresql://...`). Ön eke göre adaptör seçilir. |
| `PAYLOAD_SECRET` | Evet | JWT/cookie imzalama anahtarı. Canlıda değiştirilirse herkesin oturumu düşer. |
| `NEXT_PUBLIC_SERVER_URL` | Evet | Sitenin tam adresi. E-postadaki takip linkleri ve CSRF bunu kullanır. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Hayır | E-posta gönderimi. Boşsa e-postalar konsola yazılır. Bkz. [07-bildirimler.md](07-bildirimler.md) |
| `ORDER_NOTIFY_EMAIL` | Hayır | Site Ayarları'ndaki bildirim listesi boşsa veya okunamazsa kullanılacak yedek alıcı |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Hayır | Telefona anlık sipariş bildirimi |
| `BLOB_READ_WRITE_TOKEN` | Vercel'de evet | Görsel depolama. Lokalde boş bırakın, görseller `web/media/` klasörüne yazılır. |
| `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID` | Hayır | Analitik ve reklam pikselleri. Bkz. [08-analitik-ve-reklam.md](08-analitik-ve-reklam.md) |
| `PAYLOAD_DB_PUSH` | Hayır | Yalnızca Postgres'te geçerlidir. `true` olursa şema otomatik itilir. Canlıda `false` kalmalı ve migration kullanılmalıdır. |

`NEXT_PUBLIC_*` ile başlayan değişkenler build sırasında koda gömülür. Değiştirdikten sonra yeniden build alın veya `pnpm dev` sürecini yeniden başlatın.

## `pnpm seed` ne oluşturur? (`web/src/seed/index.ts`)

- **Hesaplar:** 1 yönetici, 2 kurye (`kurye@koskmanav.com` motorlu, `kurye2@koskmanav.com` araçlı) ve 1 müşteri (`musteri@koskmanav.com`, %5 özel indirimli, kayıtlı adresli). Şifreler kök `README.md` içinde.
- **6 kategori:** Sebzeler, Meyveler, Mevsim Meyveleri, Yeşillikler, Toplu Alım (Kasa), Kuru Gıda & Kahvaltılık. Yaklaşık 47 ürün. Bazılarında toplu fiyat kademesi, eski fiyat ve mevsim ayları tanımlıdır.
- **5 banner:** 3 tanesi `hero`, 2 tanesi `home_middle`
- **Kuponlar:** `HOSGELDIN` (%10, en az 250 ₺, yalnızca ilk sipariş), `KOSK50` (50 ₺, en az 600 ₺)
- **Sayfalar:** `sss` (soru-cevaplı), `mesafeli-satis-sozlesmesi`, `gizlilik`, `iade`. Sözleşme metinleri **şablondur** ve hukukçuya kontrol ettirilmelidir.
- Site Ayarları varsayılan değerlerle başlatılır.

Ürün ve fiyatlar örnektir. Gerçek değerleri panelden girin.

## Faydalı komutlar (`web/` içinde)

| Komut | Ne yapar |
|---|---|
| `pnpm dev` | Geliştirme sunucusu |
| `pnpm devsafe` | `.next` önbelleğini silip başlatır (garip hatalarda) |
| `pnpm build` / `pnpm start` | Üretim build'i ve çalıştırma |
| `pnpm seed` | Örnek veri |
| `pnpm generate:types` | Koleksiyon değişince `src/payload-types.ts` dosyasını yeniden üretir |
| `pnpm generate:importmap` | Panelde özel bileşen eklenince import map'i yeniler |
| `pnpm payload <komut>` | Payload CLI (örn. `migrate:create`, `migrate`) |
| `pnpm typecheck` / `pnpm lint` | Tip ve lint kontrolü |
| `pnpm test` | Birim testleri (Vitest, veritabanı gerekmez) |
| `pnpm test:e2e` | Uçtan uca duman testi (Playwright, çalışan sunucu gerekir) |

## Test ve lint

- **Birim testleri:** `pnpm test` → `src/shared/*.test.ts` (fiyat/indirim/teslimat ücreti, çalışma saatleri ve randevu aralıkları, Türkçe arama). Sunucu ve veritabanı gerekmez. İzleme modu: `pnpm test:watch`. Ayar: `web/vitest.config.mts`.
- **E2E duman testi:** `web/e2e/smoke.spec.ts` ana sayfa → ürün listesi → sepete ekle → sepet → ödeme sayfası akışını dener; **sipariş göndermez**. Sunucuyu kendisi başlatmaz:

  ```bash
  pnpm dev                 # 1. terminal (seed edilmiş veriyle)
  pnpm test:e2e            # 2. terminal
  E2E_BASE_URL=https://onizleme-adresi pnpm test:e2e   # başka bir ortama karşı
  ```

  Tarayıcı kurulu değilse bir kez `pnpm exec playwright install chromium`. Ayar: `web/playwright.config.ts`.
- **Lint:** `pnpm lint` — ESLint 9 flat config (`web/eslint.config.mjs`), `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`. Üretilen dosyalar (`src/payload-types.ts`, `src/app/(payload)/**`, `src/migrations/**`) hariç tutulur.

## Sıfırdan başlamak

Lokal veritabanını sıfırlamak için `pnpm dev` sürecini durdurun, `web/kosk-manav.db` dosyasını (varsa `-shm`/`-wal` dosyalarıyla birlikte) silin ve `pnpm seed` komutunu yeniden çalıştırın. Lokal görseller `web/media/` klasöründedir.

## Sık karşılaşılan sorunlar

- **"missing secret key":** `.env` içinde `PAYLOAD_SECRET` boş.
- **Panelde koleksiyon değişikliği görünmüyor:** `pnpm devsafe` ile başlatın. Lokal SQLite'ta şema geliştirme modunda otomatik güncellenir.
- **E-posta gelmiyor:** SMTP boşsa e-posta gönderilmez, terminalde görünür. Bkz. [07-bildirimler.md](07-bildirimler.md)
- **Telefondan lokal siteye erişim (mobil test):** Bilgisayarın yerel IP adresini kullanın (`http://192.168.x.x:3000`). Ayrıntı için [10-mobil-uygulama.md](10-mobil-uygulama.md).
- **SQLite kullanıyorsanız `pnpm payload migrate` çalıştırmayın.** Migration dosyaları Postgres içindir (lokal Postgres için aşağıdaki nota bakın). Bkz. [09-vercel-yayina-alma.md](09-vercel-yayina-alma.md)

## Not: Yerelde Postgres önerilir (28 Eki 2026)

SQLite'ın "push" modu, alan varsayılan değeri değişince tabloyu yeniden kurmaya çalışıp `index ... already exists` hatasıyla kilitlenebiliyor. Bu yüzden yerelde de canlıdaki gibi **Postgres + migration** kullanıyoruz:

```bash
# web/.env
DATABASE_URL=postgresql://KULLANICI:SIFRE@localhost:5432/kosk_dev
PAYLOAD_DB_PUSH=false

pnpm payload migrate     # tabloları kur
pnpm seed && pnpm seed:images
pnpm dev
```

Şema (koleksiyon alanı) değiştirdiğinde: `pnpm payload migrate:create <isim>` → oluşan dosyayı commit et. Vercel build'i (`pnpm payload migrate && pnpm build`) canlıya otomatik uygular.
