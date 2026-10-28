# 05 — API

Taban adres: `NEXT_PUBLIC_SERVER_URL` (lokal: `http://localhost:3000`). Tüm uçlar `/api` altındadır. Web sitesi ve mobil uygulama aynı API'yi kullanır.

- **Kimlik doğrulama:** Web'de `payload-token` cookie'si, mobilde `Authorization: JWT <token>` başlığı kullanılır.
- **CORS:** `*` (mobil için). Cookie ile çalışan form istekleri yalnızca `NEXT_PUBLIC_SERVER_URL` kaynağından kabul edilir (CSRF).
- GraphQL de açıktır (`/api/graphql`) ama istemciler REST kullanır.

## 1. Özel uç noktalar

Kaynak: `web/src/endpoints/orders.ts` ve `web/src/endpoints/courier.ts`.

### `POST /api/orders/quote`: sepet önizleme
Kimlik doğrulama istemez. Müşteri girişliyse kişiye özel indirim de hesaba katılır.

```json
// İstek
{
  "items": [{ "productId": 3, "quantity": 12 }],
  "couponCode": "HOSGELDIN",
  "forceCar": false,
  "phone": "05321234567"
}
```

```json
// Cevap 200
{
  "quote": {
    "lines": [
      { "productId": 3, "name": "Domates", "unit": "kg", "unitPrice": 34.9, "quantity": 12,
        "weightPerUnitKg": 1, "bulkTiers": [{ "minQty": 10, "unitPrice": 29.9 }, { "minQty": 20, "unitPrice": 27.5 }],
        "effectiveUnitPrice": 29.9, "lineTotal": 358.8, "bulkApplied": true }
    ],
    "subtotal": 358.8,
    "totalWeightKg": 12,
    "vehicle": "motor",
    "deliveryFee": 39.9,
    "discount": 35.88,
    "discountSource": "coupon",
    "discountLabel": "Kupon (HOSGELDIN)",
    "total": 362.82,
    "minOrderAmount": 250,
    "belowMinimum": false,
    "amountToFreeDelivery": 427.08
  },
  "errors": [],
  "couponError": null,
  "couponApplied": true
}
```

- `errors`: satıştan kalkmış veya stokta olmayan ürünler için mesajlar. Bu ürünler hesaba katılmaz.
- `couponError`: "Kupon kodu geçersiz", "Kuponun süresi dolmuş", "Kupon kullanım limiti doldu" veya "Bu kupon sadece ilk siparişte geçerli".
- `discountSource`: `none`, `coupon`, `tier` (sepet kademesi) veya `user` (müşteriye özel). Yalnızca en yüksek indirim uygulanır.
- `forceCar: true` gönderilirse ağırlık ne olursa olsun araçla teslimat hesaplanır.
- Sepette en fazla 100 satır dikkate alınır. Miktar 2 ondalığa yuvarlanır.

### `POST /api/orders/checkout`: siparişi oluştur
Kimlik doğrulama istemez (misafir sipariş). Müşteri girişliyse sipariş `customer` alanıyla hesaba bağlanır. **Fiyatlar sunucuda yeniden hesaplanır**, istemcinin gönderdiği tutarlar kullanılmaz.

```json
// İstek
{
  "items": [{ "productId": 3, "quantity": 12 }],
  "couponCode": "HOSGELDIN",
  "customerName": "Ayşe Yılmaz",
  "phone": "0532 123 45 67",
  "email": "ayse@example.com",
  "neighborhood": "Fakıuşağı",
  "address": "Atatürk Cad. No:12 Daire:3",
  "directions": "Eczanenin üstü",
  "note": "Domatesler sert olsun",
  "paymentMethod": "cash",
  "source": "web"
}
```

```json
// Cevap 201
{ "orderNumber": "KM261028-4821", "trackingCode": "H7KQ2M9P", "total": 362.82, "id": 17 }
```

Doğrulama kuralları ve hata cevapları (HTTP 400):

| Durum | Cevap |
|---|---|
| Site Ayarları'nda "Sipariş alımı açık" kapalı | `{ "error": "Şu an sipariş alamıyoruz, ..." }` |
| Alan hataları | `{ "error": "Lütfen bilgileri kontrol edin", "fieldErrors": { "phone": "...", "address": "..." } }` |
| `phone` | Rakamlar alınır, baştaki `90` veya `0` atılır, kalan **10 hane** olmalı. `0XXXXXXXXXX` biçiminde saklanır. |
| `address` | En az 10 karakter |
| `neighborhood` | Site Ayarları'ndaki mahalle listesinde bulunmalı (liste boşsa her değer kabul edilir) |
| `paymentMethod` | `cash` veya `card_on_delivery` |
| Sepet boş, ürün pasif veya stokta yok | `{ "error": "<ilk hata>" }` |
| Kupon hatalı | `{ "error": "<couponError>" }`. Checkout'ta geçersiz kupon siparişi **durdurur**. |
| Minimum tutar altında | `{ "error": "Minimum sipariş tutarı 250 ₺" }` |

Sipariş oluşunca:
- `orderNumber` = `KM<YYMMDD>-<4 hane>`, `trackingCode` = 8 karakter (karışabilecek harfler `0/O/1/I` kullanılmaz).
- `status = pending`, `source` = `app` ya da `web`.
- Kupon gerçekten uygulandıysa `usedCount` 1 artar.
- `afterChange` hook'u dükkân sahibine e-posta ve Telegram, müşteriye e-posta gönderir. Bildirim hatası siparişi bozmaz.

### `GET /api/orders/track/:code`: herkese açık takip
`:code` olarak takip kodu veya sipariş numarası verilebilir, büyük/küçük harf fark etmez. **Adres ve müşteri telefonu döndürmez.**

```json
// GET /api/orders/track/H7KQ2M9P → 200
{
  "orderNumber": "KM261028-4821",
  "trackingCode": "H7KQ2M9P",
  "status": "on_the_way",
  "statusHistory": [{ "status": "pending", "at": "2026-10-28T09:12:00.000Z", "id": "..." }],
  "deliveryVehicle": "motor",
  "neighborhood": "Fakıuşağı",
  "total": 362.82,
  "paymentMethod": "cash",
  "itemCount": 1,
  "createdAt": "2026-10-28T09:12:00.000Z",
  "deliveredAt": null,
  "estimatedMinutes": 40,
  "store": { "lat": 37.0742, "lng": 36.2478, "name": "Köşk Manav" },
  "courier": {
    "name": "Mehmet",
    "vehicle": "motor",
    "phone": "05001112233",
    "location": { "lat": 37.0705, "lng": 36.2405, "heading": null, "updatedAt": "2026-10-28T09:40:00.000Z" }
  }
}
```

- Kuryenin **telefonu ve konumu yalnızca `status = on_the_way` iken** döner, diğer durumlarda `null` olur. Kurye adı yalnızca ilk isim olarak verilir.
- Kurye atanmamışsa `courier: null` döner. Sipariş bulunamazsa `404 { "error": "Sipariş bulunamadı" }`.
- Takip sayfası bu ucu birkaç saniyede bir yoklar (polling).

### `POST /api/orders/courier-update`: kurye durumu ilerletir
Kurye veya yönetici oturumu gerekir.

```json
// İstek
{ "orderId": 17, "status": "on_the_way" }
// Cevap 200
{ "ok": true, "status": "on_the_way" }
```

- Kurye yalnızca `on_the_way` ve `delivered` gönderebilir, ve yalnızca **kendisine atanmış** siparişler için (aksi halde `403 "Bu sipariş size atanmamış"`).
- Yönetici `ORDER_FLOW` içindeki her durumu gönderebilir: `pending`, `confirmed`, `preparing`, `on_the_way`, `delivered`. İptal işlemi panelden yapılır.
- Hatalar: `401 Yetkisiz`, `400 Geçersiz durum`, `404 Sipariş bulunamadı`.

### `POST /api/couriers/location`: kurye konumu
Kurye (veya yönetici) oturumu gerekir. Konum oturumdaki kuryenin kaydına yazılır.

```json
// İstek
{ "lat": 37.0705, "lng": 36.2405, "heading": 120, "online": true }
// Cevap 200
{ "ok": true }
```

- Geçerli koordinat yoksa yalnızca `isOnline` güncellenir. Mesai bitince `{ "online": false }` gönderin.
- Önerilen gönderim aralığı: yoldayken 10–15 saniye.

## 2. Payload REST (hazır uçlar)

Sorgu sözdizimi: `?where[alan][operator]=değer&limit=20&page=1&sort=-createdAt&depth=1`. Operatörler `equals`, `not_equals`, `in`, `like`, `contains`, `greater_than`, `less_than_equal`, `exists` gibi ifadelerdir. Liste cevapları `{ docs, totalDocs, limit, page, totalPages, hasNextPage, ... }` biçimindedir.

### Katalog (herkese açık)
```http
GET /api/categories?sort=sortOrder&limit=50
GET /api/products?where[category][equals]=2&sort=sortOrder&limit=100&depth=1
GET /api/products?where[slug][equals]=domates&depth=1
GET /api/products?where[name][like]=domat               # arama
GET /api/products?where[isFeatured][equals]=true        # çok satanlar
GET /api/products?where[isSeasonal][equals]=true        # mevsim adayları → istemcide isInSeason(seasonMonths) ile süzülür
GET /api/banners?where[placement][equals]=hero&sort=sortOrder
GET /api/pages?where[slug][equals]=sss
GET /api/globals/site-settings                          # fiyat ayarları, mahalleler, mağaza konumu
```

- Ziyaretçi yalnızca `active = true` ürün ve bannerları görür.
- **Banner tarih aralığı (`startsAt`/`endsAt`) erişim kuralında süzülmez.** Sorguda veya istemcide ayrıca filtrelenmelidir, örneğin:
  `GET /api/banners?where[placement][equals]=hero&where[or][0][endsAt][exists]=false&where[or][1][endsAt][greater_than]=2026-10-28T00:00:00Z`
- Mevsim filtresi istemcide yapılır: `isInSeason(product.seasonMonths)` (`shared/pricing.ts`). `seasonMonths` değerleri `"1"` ile `"12"` arasında string'lerdir.

### Müşteri hesabı (`customers`)
```http
POST /api/customers                 # üye ol
{ "email": "a@b.com", "password": "Gizli123!", "name": "Ayşe Yılmaz", "phone": "05321234567", "marketingConsent": false }

POST /api/customers/login
{ "email": "musteri@koskmanav.com", "password": "Musteri1234!" }
→ 200 { "message": "...", "user": { "id": 1, "name": "Ayşe Yılmaz", "discountPercent": 5, "addresses": [...], ... }, "token": "eyJ...", "exp": 1767000000 }

GET  /api/customers/me              # oturumdaki müşteri ({ user, token, exp })
POST /api/customers/logout
POST /api/customers/refresh-token
POST /api/customers/forgot-password { "email": "..." }   # SMTP gerekir
POST /api/customers/reset-password  { "token": "...", "password": "..." }
PATCH /api/customers/:id            # kendi bilgisi ve adresleri (discountPercent değiştirilemez)
{ "addresses": [{ "title": "Ev", "neighborhood": "Fakıuşağı", "address": "...", "directions": "..." }] }

GET /api/orders?sort=-createdAt&depth=0     # müşterinin YALNIZCA kendi siparişleri
```

### Kurye hesabı (`couriers`)
```http
POST /api/couriers/login   { "email": "kurye@koskmanav.com", "password": "Kurye1234!" }
GET  /api/couriers/me
POST /api/couriers/logout
GET  /api/orders?where[status][in]=confirmed,preparing,on_the_way&sort=createdAt&depth=1   # YALNIZCA kendisine atananlar
```
Kurye hesabını yalnızca yönetici oluşturur (`POST /api/couriers` müşteriye ve ziyaretçiye kapalıdır).

### Formlar (herkese açık oluşturma)
```http
POST /api/contact-messages
{ "name": "Ali Veli", "phone": "05xx...", "email": "ali@example.com", "subject": "Öneri", "message": "..." }

POST /api/bulk-requests
{ "businessName": "Lezzet Lokantası", "contactName": "Ali", "phone": "05xx...", "address": "...",
  "frequency": "weekly", "items": "Domates 30 kg, Soğan 20 kg ..." }
```
`frequency` değerleri: `once`, `weekly`, `daily`. Her iki form da kaydedilince yöneticiye bildirim gönderir.

### Görseller
`GET /api/media/file/<dosya>` ile alınır. Blob açıkken görsel URL'si Vercel Blob adresidir. Doküman içindeki `url` ve `sizes.thumbnail.url`, `sizes.card.url`, `sizes.banner.url` alanlarını kullanın.

## 3. Yetki özeti

| Uç | Ziyaretçi | Müşteri | Kurye | Yönetici |
|---|---|---|---|---|
| Ürün, kategori, banner, sayfa, site-settings okuma | ✓ (aktifler) | ✓ | ✓ | ✓ (hepsi) |
| `orders/quote`, `orders/checkout`, `orders/track/:code` | ✓ | ✓ | ✓ | ✓ |
| `GET /api/orders` | ✗ | Kendi siparişleri | Kendisine atananlar | Hepsi |
| `orders/courier-update` | ✗ | ✗ | Yalnızca on_the_way/delivered, kendi siparişi | Hepsi |
| `couriers/location` | ✗ | ✗ | ✓ | ✓ |
| Kupon okuma | ✗ | ✗ | ✗ | ✓ |
| İçerik yazma (ürün, banner, ayar...) | ✗ | ✗ | ✗ | ✓ |
