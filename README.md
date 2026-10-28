# Köşk Manav

**Osmaniye Merkez'in sanal manavı.** Taze meyve-sebze siparişi veren bir web sitesi ve bir mobil uygulama. İkisi aynı backend'i kullanır. Siparişler motor kuryeyle, ağır siparişler araçla kapıya gelir. Ödeme **sadece kapıda** alınır: nakit veya kart (kurye POS cihazı getirir).

| Parça | Teknoloji | Klasör |
|---|---|---|
| Web sitesi + API + yönetim paneli | Next.js 16, React 19, TypeScript, Mantine 8, Payload CMS 3.92 | `web/` |
| Mobil uygulama (müşteri + kurye modu) | Expo + expo-router | `mobile/` (yapım aşamasında) |
| Ortak fiyat ve sabit kodu | Saf TypeScript | `web/src/shared/` |
| Veritabanı | Lokalde SQLite (`web/kosk-manav.db`), Vercel'de Postgres (Neon) | — |

## Hızlı başlangıç (lokal)

Gerekenler: Node.js 22 veya üstü (`web/package.json` → `engines`) ve pnpm 9 veya üstü.

```bash
cd web
pnpm install
cp .env.example .env      # PAYLOAD_SECRET'ı uzun, rastgele bir değerle değiştirin
pnpm seed                 # örnek kategoriler, ürünler, bannerlar, kuponlar ve demo hesaplar
pnpm dev
```

- Site: http://localhost:3000
- Yönetim paneli: http://localhost:3000/admin

Demo hesaplar (`pnpm seed` oluşturur, **canlıda değiştirin**):

| Rol | E-posta | Şifre | Nereden girer |
|---|---|---|---|
| Yönetici (CMS) | `admin@koskmanav.com` | `Kosk1234!` | `/admin` |
| Kurye | `kurye@koskmanav.com` | `Kurye1234!` | `/kurye` veya mobil kurye modu |
| Müşteri | `musteri@koskmanav.com` | `Musteri1234!` | `/giris` veya mobil uygulama |

Lokalde SMTP tanımlı değilse sipariş e-postaları gönderilmez, sunucu konsoluna yazılır.

## Klasör yapısı

```
kosk-manav/
├── README.md
├── docs/                       # Türkçe dokümantasyon (aşağıda)
├── web/
│   ├── .env.example
│   └── src/
│       ├── payload.config.ts   # DB/e-posta/Blob seçimi, koleksiyonlar
│       ├── access/             # Yetki kuralları (users / customers / couriers)
│       ├── collections/        # Orders, Products, Categories, Banners, Coupons, Pages,
│       │                       # Media, Forms (iletişim + toplu sipariş), Couriers, Customers, Users
│       ├── globals/SiteSettings.ts
│       ├── endpoints/          # orders.ts (quote, checkout, track, courier-update), courier.ts (location)
│       ├── lib/                # notify.ts (e-posta + Telegram), orderEmail.ts, settings.ts, slug.ts
│       ├── shared/             # pricing.ts, constants.ts (web + mobil ortak)
│       ├── seed/index.ts       # pnpm seed
│       └── app/                # (frontend) site sayfaları, (payload) admin + REST/GraphQL
└── mobile/                     # Expo uygulaması (yapım aşamasında)
```

## Dokümantasyon

1. [Genel bakış](docs/01-genel-bakis.md): iş modeli, kapsam, özellikler
2. [Mimari](docs/02-mimari.md): diyagram, koleksiyonlar, 3 hesap tipi
3. [Lokal kurulum](docs/03-kurulum.md)
4. [Yönetim paneli kılavuzu](docs/04-yonetim-paneli-kilavuzu.md): dükkân sahibi için
5. [API](docs/05-api.md)
6. [Sipariş ve teslimat akışı](docs/06-siparis-teslimat-akisi.md)
7. [Bildirimler (Gmail, Telegram)](docs/07-bildirimler.md)
8. [Analitik ve reklam](docs/08-analitik-ve-reklam.md)
9. [Vercel'de yayına alma](docs/09-vercel-yayina-alma.md)
10. [Mobil uygulama](docs/10-mobil-uygulama.md)
11. [Yol haritası](docs/11-yol-haritasi.md)

> Not: `web/README.md` dosyası Payload şablonundan kalmadır ve güncel değildir. Bu dosyayı ve `docs/` klasörünü esas alın.
