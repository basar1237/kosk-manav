# Köşk Manav — Web

Köşk Manav'ın web sitesi, yönetim paneli ve API'si. Tek bir Next.js uygulaması:

- **Next.js 16** (App Router) + **Mantine 8** — müşteri sitesi (`src/app/(frontend)`), kurye ve operasyon ekranları
- **Payload CMS 3** — yönetim paneli (`/admin`), koleksiyonlar ve REST/GraphQL API (`/api`)
- **Postgres** (canlıda Neon) veya lokalde **SQLite**
- `src/shared/` — web ve mobil uygulamanın ortak kullandığı saf TypeScript (fiyat, teslimat saatleri, arama)

Proje geneli için kök [README](../README.md), ayrıntılı belgeler için [`../docs/`](../docs/) klasörüne bakın.

## Kurulum

Gereksinimler: Node.js 22.23.4+ veya 24.22.1+, pnpm 9–11.

```bash
cd web
pnpm install
cp .env.example .env
```

`.env` içinde en azından `PAYLOAD_SECRET` (32+ karakter rastgele değer) ve `DATABASE_URL` ayarlayın. Tüm değişkenler `.env.example` dosyasında açıklamalıyla birlikte listelenmiştir.

### Veritabanı

`DATABASE_URL` ön ekine göre adaptör seçilir:

| Seçenek | `DATABASE_URL` | Şema |
|---|---|---|
| Lokal Postgres (önerilir) | `postgresql://KULLANICI:SIFRE@localhost:5432/kosk_dev` | `pnpm payload migrate` |
| SQLite (hızlı deneme) | `file:./kosk-manav.db` | Geliştirmede otomatik itilir, migrate gerekmez |

Postgres ile:

```bash
pnpm payload migrate   # tabloları kur (src/migrations)
pnpm seed              # örnek ürünler, kuponlar ve demo hesaplar
pnpm seed:images       # (isteğe bağlı) ürün görselleri
pnpm dev               # http://localhost:3000  ve  http://localhost:3000/admin
```

Demo hesap bilgileri kök [README](../README.md) dosyasındadır.

Koleksiyon alanı değiştirdiğinizde: `pnpm payload migrate:create <isim>` ve `pnpm generate:types`.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `pnpm dev` | Geliştirme sunucusu |
| `pnpm build` / `pnpm start` | Üretim build'i ve çalıştırma |
| `pnpm seed` | Örnek veri (tekrar çalıştırmak güvenlidir) |
| `pnpm test` | Birim testleri (Vitest) — `src/shared/*.test.ts` |
| `pnpm test:watch` | Birim testleri izleme modunda |
| `pnpm test:e2e` | Uçtan uca duman testi (Playwright) — aşağıya bakın |
| `pnpm lint` | ESLint (flat config, `eslint-config-next`) |
| `pnpm typecheck` | TypeScript tip kontrolü |
| `pnpm generate:types` | `src/payload-types.ts` dosyasını yeniden üretir |

### Testler

- **Birim testleri** veritabanı ya da sunucu gerektirmez: `pnpm test`.
- **E2E testleri** sunucuyu kendisi başlatmaz. Önce ayrı bir terminalde `pnpm dev` (seed edilmiş veriyle) çalıştırın, sonra `pnpm test:e2e`. Varsayılan adres `http://localhost:3000`; başka bir adres için `E2E_BASE_URL` ortam değişkenini verin. İlk seferde tarayıcı gerekirse: `pnpm exec playwright install chromium`. Test gerçek sipariş **vermez**; ödeme sayfasının açıldığını doğrular.

## Belgeler

- [Genel bakış](../docs/01-genel-bakis.md) · [Mimari](../docs/02-mimari.md) · [Lokal kurulum](../docs/03-kurulum.md)
- [Yönetim paneli kılavuzu](../docs/04-yonetim-paneli-kilavuzu.md) · [API](../docs/05-api.md) · [Sipariş ve teslimat akışı](../docs/06-siparis-teslimat-akisi.md)
- [Bildirimler](../docs/07-bildirimler.md) · [Analitik ve reklam](../docs/08-analitik-ve-reklam.md) · [Vercel'e yayına alma](../docs/09-vercel-yayina-alma.md)
- [Mobil uygulama](../docs/10-mobil-uygulama.md) · [Yol haritası](../docs/11-yol-haritasi.md)
