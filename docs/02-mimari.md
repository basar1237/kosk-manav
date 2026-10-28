# 02 — Mimari

## Genel resim

Tek bir Next.js uygulaması (`web/`) üç işi birlikte yapar: müşteri sitesini sunar, REST/GraphQL API'yi verir ve yönetim panelini barındırır. Payload CMS 3, Next.js'in içinde çalışır. Mobil uygulama ayrı bir backend kullanmaz, aynı API'yi çağırır.

```mermaid
flowchart LR
  subgraph İstemciler
    W["Web sitesi<br/>Next.js 16 + Mantine<br/>(app/(frontend))"]
    K["/kurye web paneli"]
    M["Mobil uygulama<br/>Expo (müşteri + kurye modu)"]
    A["Yönetim paneli<br/>/admin"]
  end

  subgraph "web/ — Next.js + Payload CMS 3"
    API["Payload REST /api/*<br/>GraphQL /api/graphql"]
    EP["Özel endpoint'ler<br/>/api/orders/quote · checkout · track/:code · courier-update<br/>/api/couriers/location"]
    PR["shared/pricing.ts<br/>(tek fiyat kaynağı)"]
    H["Orders hook'ları<br/>(afterChange → bildirim)"]
  end

  DB[("Veritabanı<br/>SQLite (lokal) / Postgres-Neon (Vercel)")]
  BL[("Görseller<br/>lokal disk / Vercel Blob")]
  SMTP["SMTP (Gmail)<br/>nodemailer"]
  TG["Telegram Bot API"]
  OSM["OpenStreetMap kareleri<br/>(Leaflet)"]

  W --> API
  W --> EP
  K --> EP
  M --> API
  M --> EP
  A --> API
  EP --> PR
  API --> DB
  EP --> DB
  API --> BL
  H --> SMTP
  H --> TG
  W -. harita .-> OSM
  M -. harita .-> OSM
```

### Bileşen seçimleri (`web/src/payload.config.ts`)

| Konu | Nasıl seçilir |
|---|---|
| Veritabanı | `DATABASE_URL`, `postgres://` veya `postgresql://` ile başlıyorsa `@payloadcms/db-postgres` kullanılır. Değilse `@payloadcms/db-sqlite` kullanılır (varsayılan `file:./kosk-manav.db`). Postgres'te şema otomatik itme yalnızca `PAYLOAD_DB_PUSH=true` iken açıktır. |
| Görseller | `BLOB_READ_WRITE_TOKEN` tanımlıysa `media` koleksiyonu Vercel Blob'a yazılır. Değilse lokal diske (`web/media/`). |
| E-posta | `SMTP_HOST` tanımlıysa nodemailer adaptörü kullanılır. `SMTP_PORT=465` olduğunda `secure` açılır. SMTP yoksa Payload e-postaları konsola yazar. |
| Dil | Panel Türkçedir (`@payloadcms/translations/languages/tr`). |
| CORS / CSRF | `cors: '*'`, mobil uygulama için. `csrf` listesinde yalnızca `NEXT_PUBLIC_SERVER_URL` bulunur. Cookie ile oturum açılacak her alan adının bu değişkende olması gerekir. |
| Editör | Lexical (zengin metin, `pages.content`) |

## Ortak kod: `web/src/shared/`

Bu klasör **saf TypeScript**tir. Node, Next veya React bağımlılığı yoktur. Bu sayede mobil uygulama aynı dosyaları Metro `watchFolders` ile doğrudan import eder.

- `constants.ts`: `BRAND`, `COLORS`, `UNITS` (kg/adet/demet/kasa/paket), `PAYMENT_METHODS`, `DELIVERY_VEHICLES`, `ORDER_STATUSES`, `ORDER_FLOW`, `MONTHS`, `DEFAULT_NEIGHBORHOODS`, `DEFAULT_STORE_LOCATION`
- `pricing.ts`: `computeQuote()`, `effectiveUnitPrice()`, `lineWeightKg()`, `isInSeason()`, `formatTL()`, `DEFAULT_PRICING`

İstemciler sepet önizlemesi için `computeQuote` fonksiyonunu kullanabilir. **Son sözü sunucu söyler:** `POST /api/orders/checkout` fiyatları veritabanından okur ve aynı fonksiyonla yeniden hesaplar.

## Koleksiyonlar ve ilişkiler

| Koleksiyon (slug) | Panel grubu | Okuma yetkisi | Açıklama |
|---|---|---|---|
| `orders` | Mağaza | Yönetici hepsini görür. Kurye kendisine atananları, müşteri kendi siparişlerini görür. | Siparişler. **Yalnızca** checkout endpoint'i oluşturur (`create: adminOnly`, endpoint `overrideAccess` kullanır). |
| `products` | Mağaza | Herkes `active=true` olanları görür, yönetici hepsini | Ürün, fiyat, birim, mevsim, toplu kademe |
| `categories` | Mağaza | Herkes | Kategoriler |
| `banners` | Kampanya | Herkes `active=true` olanları görür | Reklam/banner, yerleşim (`placement`) |
| `coupons` | Kampanya | Yalnızca yönetici | Kupon doğrulaması sunucuda yapılır |
| `pages` | İçerik | Herkes | Hakkımızda, SSS, sözleşmeler |
| `media` | İçerik | Herkes | Görseller (thumbnail 300, card 600, banner 1600×600) |
| `contact-messages` | Talepler | Oluşturma herkese açık, okuma yöneticiye | İletişim formu |
| `bulk-requests` | Talepler | Oluşturma herkese açık, okuma yöneticiye | Toplu sipariş talebi |
| `couriers` | Teslimat | Yönetici ve kuryenin kendisi | Kurye hesabı (auth) |
| `customers` | (gizli) | Yönetici ve müşterinin kendisi | Müşteri hesabı (auth) |
| `users` | Ayarlar | Yalnızca yönetici | Panel yöneticileri (auth) |
| `site-settings` (global) | Ayarlar | Herkes okur, yönetici günceller | Mağaza, teslimat/fiyat, mahalleler, bildirim e-postaları |

```mermaid
erDiagram
  CATEGORIES ||--o{ PRODUCTS : "category"
  MEDIA ||--o{ PRODUCTS : "images (hasMany)"
  MEDIA ||--o{ CATEGORIES : "image"
  MEDIA ||--o{ BANNERS : "image"
  CUSTOMERS ||--o{ ORDERS : "customer (opsiyonel)"
  COURIERS ||--o{ ORDERS : "courier"
  PRODUCTS ||--o{ ORDER_ITEMS : "items[].product"
  ORDERS ||--|{ ORDER_ITEMS : "items[] (dizi alanı)"
  ORDERS ||--o{ STATUS_HISTORY : "statusHistory[]"
  CUSTOMERS ||--o{ ADDRESSES : "addresses[]"
```

Notlar:
- Sipariş satırları (`items[]`) ürün adını, birimini, birim fiyatını ve tutarını **kopyalayarak** saklar. Ürün fiyatı sonradan değişse de eski sipariş değişmez.
- `coupons.code` kaydedilirken otomatik büyük harfe çevrilir.
- `products`, `categories` ve `pages` içindeki `slug` alanı boş bırakılırsa addan üretilir. Türkçe karakterler dönüştürülür (`lib/slug.ts`).

## Yetki modeli: üç hesap tipi

`web/src/access/index.ts` içinde `req.user.collection` değerine bakılır:

| Yardımcı | Anlamı |
|---|---|
| `isAdmin(req)` | Oturum `users` koleksiyonundan |
| `isCourier(req)` | Oturum `couriers` koleksiyonundan |
| `isCustomer(req)` | Oturum `customers` koleksiyonundan |
| `adminOnly` | Yalnızca yönetici |
| `adminOrSelf(collection)` | Yönetici hepsini, hesap sahibi yalnızca kendi kaydını görür |
| `publishedOrAdmin(field)` | Herkes `field = true` olanları, yönetici hepsini görür |

```mermaid
flowchart TB
  U["users<br/>(Yönetici)"] -->|"/admin girişi<br/>access.admin = isAdmin"| P["Yönetim paneli"]
  C["customers<br/>(Müşteri)"] -->|"/api/customers/login"| S["Site / uygulama<br/>sipariş, hesabım"]
  K["couriers<br/>(Kurye)"] -->|"/api/couriers/login"| KP["/kurye ve mobil kurye modu<br/>konum, durum güncelleme"]
  C -. "panele giremez" .-x P
  K -. "panele giremez" .-x P
```

- **users:** `access.admin = isAdmin`. Panele yalnızca bu koleksiyondaki hesaplar girer. Yeni yöneticiyi yalnızca başka bir yönetici ekler.
- **customers:** `create: anyone`, yani herkes üye olabilir. `admin.hidden: true` olduğu için panel menüsünde görünmez. `discountPercent` (müşteriye özel indirim, 0 ile 50 arası) alanını yalnızca yönetici değiştirebilir. Token süresi 30 gündür.
- **couriers:** Kurye hesabını yalnızca yönetici oluşturur ve günceller. Kurye kendi kaydını okuyabilir ama alanlarını değiştiremez. Konumunu `POST /api/couriers/location` endpoint'i ile gönderir (endpoint `overrideAccess` kullanır). Token süresi 7 gündür.

**Oturum taşıma:**
- Web: Payload `payload-token` cookie'sini kullanır (`sameSite: Lax`). Cookie adı üç koleksiyon için de aynıdır. Bu yüzden **aynı tarayıcıda aynı anda tek oturum** açık kalır. Örneğin `/admin`'e giriş yapan biri `/giris` ile müşteri olarak da girerse önceki oturum değişir.
- Mobil: Login cevabındaki `token` güvenli depoda saklanır ve her istekte `Authorization: JWT <token>` başlığıyla gönderilir.
