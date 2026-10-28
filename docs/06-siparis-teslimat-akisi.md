# 06 — Sipariş ve Teslimat Akışı

## Uçtan uca akış

```mermaid
sequenceDiagram
  autonumber
  participant M as Müşteri (web/mobil)
  participant API as /api/orders
  participant DB as Veritabanı
  participant Y as Dükkân sahibi
  participant K as Kurye (/kurye, mobil)

  M->>API: POST /quote (sepet önizleme)
  API-->>M: tutar, indirim, motor/araç, ücretsiz teslimata kalan
  M->>API: POST /checkout (adres, mahalle, ödeme yöntemi)
  API->>DB: fiyatları DB'den okur, computeQuote, sipariş oluşturur (pending)
  API-->>Y: e-posta + Telegram "YENİ SİPARİŞ"
  API-->>M: e-posta "Siparişiniz alındı" + takip kodu
  Y->>DB: panelde Onaylandı → Hazırlanıyor, kurye atar
  DB-->>M: her durumda e-posta
  K->>API: POST /courier-update {on_the_way}
  loop yoldayken ~10-15 sn
    K->>API: POST /api/couriers/location {lat,lng}
    M->>API: GET /track/:kod (polling)
    API-->>M: durum + mağaza + kurye konumu (harita)
  end
  K->>API: POST /courier-update {delivered} (kapıda ödeme alındı)
  API-->>M: e-posta "Teslim Edildi"
  API-->>Y: e-posta/Telegram "Teslim Edildi"
```

## Sipariş durumları (`ORDER_STATUSES`)

```mermaid
stateDiagram-v2
  [*] --> pending: checkout
  pending --> confirmed: yönetici
  confirmed --> preparing: yönetici
  preparing --> on_the_way: kurye / yönetici
  on_the_way --> delivered: kurye / yönetici
  pending --> cancelled: yönetici (panel)
  confirmed --> cancelled
  preparing --> cancelled
  on_the_way --> cancelled
  delivered --> [*]
  cancelled --> [*]
```

| Değer | Etiket | Not |
|---|---|---|
| `pending` | Sipariş Alındı | Checkout oluşturur |
| `confirmed` | Onaylandı | Panelden |
| `preparing` | Hazırlanıyor | Panelden |
| `on_the_way` | Yolda | Kurye "Yola çıktım" der. **Kurye konumu yalnızca bu durumda müşteriye gösterilir.** |
| `delivered` | Teslim Edildi | `deliveredAt` otomatik dolar |
| `cancelled` | İptal Edildi | Yalnızca panelden. İptal edilen siparişler "ilk sipariş" kupon kontrolünde sayılmaz. |

- Durum her değiştiğinde `statusHistory` alanına `{ status, at }` eklenir (`Orders` → `beforeChange` hook).
- Müşterinin e-postası varsa her değişiklikte ona e-posta gider. `delivered` ve `cancelled` durumlarında yöneticiye de bildirim gider.
- Kurye atamak durumu değiştirmez. "Yolda" durumunu kurye başlatır.
- Paneldeki kod şu an durum geçişlerinin sırasını zorlamaz. Yönetici istediği duruma geçebilir.

## Motor ve araç kuralı

`web/src/shared/pricing.ts` → `computeQuote()`:

1. **Satır ağırlığı:** Birim `kg` ise ağırlık miktara eşittir. Diğer birimlerde `miktar × weightPerUnitKg` hesaplanır (değer yoksa 0,5 kg kabul edilir).
2. **Toplam ağırlık** > `carWeightThresholdKg` (varsayılan **25 kg**) ise ya da istekte `forceCar: true` varsa **araç (`car`)** seçilir. Diğer durumlarda **motor (`motor`)**.
3. Teslimat ücreti, **indirim düşüldükten sonraki** tutara göre hesaplanır:

| Araç | Ücret | Ücretsiz eşiği |
|---|---|---|
| Motor | `motorDeliveryFee` = 39,90 ₺ | `freeDeliveryThreshold` = 750 ₺ |
| Araç | `carDeliveryFee` = 89,90 ₺ | `carFreeDeliveryThreshold` = 2.500 ₺ |

Örnekler:
- 6 kg karışık sebze, 420 ₺ → motor, 39,90 ₺
- 2 kasa domates (2 × 15 kg = 30 kg), 858 ₺ → **araç**, 89,90 ₺
- 1 çuval patates (25 kg) → tam 25 kg, eşiği **geçmediği** için motor. Gerçekte motora sığmıyorsa panelden "Teslimat aracı" alanını değiştirin veya eşiği düşürün.

Seçilen araç siparişte `deliveryVehicle` alanına ve toplam ağırlık `totalWeightKg` alanına yazılır. Yönetici panelden değiştirebilir.

## Fiyat hesabı sırası

1. Her satırda **toplu fiyat kademesi** kontrol edilir: miktar kademeyi geçiyor ve kademe fiyatı normal fiyattan düşükse en uygun kademe uygulanır (`bulkApplied: true`).
2. `subtotal` = satır toplamları
3. **İndirim adayları** belirlenir: kupon (`minCartTotal` sağlanıyorsa), sepet kademesi (1.500 ₺ → %5, 3.000 ₺ → %10) ve müşteriye özel yüzde. **Yalnızca en yüksek tutarlı olan** uygulanır. Kampanyalar birleşmez.
4. Araç seçimi ve teslimat ücreti (yukarıdaki kural)
5. `total = subtotal − discount + deliveryFee`
6. `subtotal < minOrderAmount` (250 ₺) ise checkout reddedilir. Minimum tutar **indirimden önceki** ara toplama göre kontrol edilir.

Toplu ürün fiyat kademesi (adım 1) bir "kampanya" sayılmaz. Bu yüzden sepet indirimi veya kuponla birlikte uygulanabilir.

## Ödeme: yalnızca kapıda

| Değer | Etiket | Nasıl |
|---|---|---|
| `cash` | Kapıda Nakit | Kurye bozuk para taşımalıdır. Müşteri "100'lük vereceğim" gibi notu sipariş notuna yazabilir. |
| `card_on_delivery` | Kapıda Kredi Kartı | Kurye POS cihazı getirir |

Online kartla ödeme yoktur, ödeme durumu tutan bir alan da yoktur. `delivered` durumu "teslim edildi ve ödeme alındı" anlamına gelir. Online ödeme planı için [11-yol-haritasi.md](11-yol-haritasi.md).

Kapıda iade: Müşteri beğenmediği ürünü kuryeye geri verebilir (SSS'te yazılı). Bu durumda sipariş tutarı şimdilik panelden elle düzeltilir.

## Canlı takip

**Kurye tarafı** (`/kurye` web paneli veya mobil kurye modu; ekranlar yapım aşamasında):
1. Kurye kendi hesabıyla girer (`/api/couriers/login`).
2. Kendisine atanmış açık siparişleri listeler (`GET /api/orders`, erişim kuralı yalnızca kendi siparişlerini döndürür).
3. "Yola çıktım" ile `POST /api/orders/courier-update {status:"on_the_way"}` gönderir.
4. Tarayıcı veya telefon GPS'iyle düzenli olarak `POST /api/couriers/location` gönderir. Web'de bunun için sayfanın açık ve ekranın uyanık kalması gerekir. Mobil uygulama bu açıdan daha güvenilirdir.
5. "Teslim ettim" ile `{status:"delivered"}` gönderir. Mesai sonunda `{online:false}` gönderir.

**Müşteri tarafı:**
- Sipariş sonrası ekranda ve e-postada `/siparis-takip/<trackingCode>` linki verilir. `/siparis-takip` sayfasında kod veya sipariş numarası elle de girilebilir.
- Sayfa `GET /api/orders/track/:code` ucunu birkaç saniyede bir yoklar. Leaflet + OpenStreetMap haritası üzerinde **mağaza** (Site Ayarları'ndaki enlem/boylam) ve **kurye** konumu gösterilir. API anahtarı gerekmez.
- Kurye telefonu ve konumu yalnızca `on_the_way` durumunda döner. Takip ucu müşterinin adresini ve telefonunu hiçbir zaman döndürmez.

> OpenStreetMap'in genel kare sunucusunun kullanım kuralları ağır trafik için uygun değildir. Trafik büyürse ücretli veya ücretsiz katmanlı bir kare sağlayıcısına (MapTiler, Stadia vb.) geçilmelidir. Bkz. yol haritası.

## Otomatik kurye ataması (28 Eki 2026)

Sipariş oluştuğu anda (`web/src/lib/assignCourier.ts`):

1. Sadece **çevrimiçi** kuryeler aday olur (kurye uygulamasında / `/kurye` sayfasında konum paylaşımını açmış olanlar).
2. **Araç uyumu**: "Araçla Teslimat" siparişine sadece araçlı kurye; motor siparişine önce motorlu, yoksa araçlı kurye.
3. Adaylardan **elinde en az aktif sipariş olan**, eşitse **dükkâna en yakın** olan seçilir.
4. Uygun kurye yoksa sipariş kuryesiz bekler; yöneticiye giden e-postada "⚠️ Kurye ATANMADI" yazar. İlk uygun kurye çevrimiçi olduğunda bekleyen siparişler (en fazla 3) otomatik ona verilir.
5. Yönetici panelden istediği zaman kuryeyi değiştirebilir. Özellik **Site Ayarları › Teslimat & Fiyat › Kuryeyi otomatik ata** ile kapatılabilir.
