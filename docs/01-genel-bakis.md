# 01 — Genel Bakış

## Köşk Manav nedir?

Köşk Manav, **Osmaniye Merkez** ilçesine hizmet veren çevrimiçi bir manavdır. Müşteri meyve, sebze, yeşillik, kahvaltılık ve toplu alım ürünlerini web sitesinden ya da mobil uygulamadan sipariş eder. Sipariş aynı gün kapıya teslim edilir.

- **Marka:** Köşk Manav. Slogan: "Bahçeden kapına, taze ve hızlı" (`web/src/shared/constants.ts` → `BRAND`)
- **Bölge:** Osmaniye Merkez. Teslimat yapılan mahalleler yönetim panelinden belirlenir.
- **Kanallar:** web sitesi, mobil uygulama (iOS/Android) ve telefonla sipariş (paneldeki `source = phone` kaydı)

## İş modeli

| Konu | Kural |
|---|---|
| Gelir | Ürün satışı ve teslimat ücreti. İleride sponsorlu banner/reklam alanları da eklenebilir. |
| Ödeme | **Yalnızca kapıda.** Nakit (`cash`) veya kapıda kredi/banka kartı (`card_on_delivery`, kurye POS getirir). Şimdilik online kartla ödeme yok. |
| Minimum sipariş | 250 ₺ (varsayılan, panelden değişir) |
| Motor kurye | 39,90 ₺. 750 ₺ ve üzeri siparişte ücretsiz. |
| Araçla teslimat | Sipariş ağırlığı 25 kg'ı geçerse araçla gider. Ücreti 89,90 ₺, 2.500 ₺ ve üzerinde ücretsiz. |
| Sepet indirimi | 1.500 ₺ üzerine %5, 3.000 ₺ üzerine %10 |
| Toplu alım (esnaf) | Ürün bazında miktar kademeleri (örn. 10 kg ve üzeri domates daha ucuz). Ayrıca restoran, kafe ve otel için "Toplu Sipariş" teklif formu var. |
| Kampanyalar | Kupon, sepet kademesi ve müşteriye özel indirim **birleşmez**. Bunlardan **en yüksek olanı** uygulanır. |

Bütün tutarlar **Site Ayarları > Teslimat & Fiyat** sekmesinden değiştirilebilir. Varsayılan değerler `web/src/shared/pricing.ts` → `DEFAULT_PRICING` içinde tanımlıdır.

## Kapsam (v1)

**Var olanlar:**
- Web sitesi, mobil uygulama ve yönetim paneli (`/admin`)
- Ürün kataloğu: kategori, arama, mevsim ürünleri, çok satanlar, rozetler, eski/yeni fiyat
- Sepet ve sipariş. Fiyat sunucuda hesaplanır, ekranda görülen tutar sunucunun hesapladığıyla aynıdır.
- Üye olmadan sipariş verilebilir. Üye müşteri adreslerini kaydedebilir ve kendi siparişlerini görür.
- Kurye paneli (`/kurye` ve mobil kurye modu): atanan siparişleri görme, "yola çıktım" ve "teslim ettim" işaretleme, canlı konum paylaşma
- Sipariş takip sayfası: harita üzerinde mağaza ve kurye konumu (Leaflet/OpenStreetMap, API anahtarı gerekmez)
- Bildirimler: dükkân sahibine e-posta ve isteğe bağlı Telegram, müşteriye e-posta
- Reklam/banner alanları, kuponlar, içerik sayfaları (SSS, sözleşmeler), iletişim ve toplu sipariş formları
- Analitik: Microsoft Clarity, Google Analytics 4, Meta Pixel, Vercel Analytics

**Kapsam dışı (bkz. [11-yol-haritasi.md](11-yol-haritasi.md)):** online kartla ödeme, SMS/WhatsApp bildirimi, push bildirimi, adetli stok takibi.

## Özellik listesi

### Müşteri tarafı (web: sayfalar yapım aşamasında)
| Sayfa | Amaç |
|---|---|
| `/` | Ana sayfa: hero slider, kategoriler, çok satanlar, mevsim meyveleri, orta şerit bannerlar |
| `/urunler` | Tüm ürünler ve arama |
| `/kategori/[slug]` | Kategori sayfası (üstte `category_top` bannerları) |
| `/urun/[slug]` | Ürün detayı: fiyat, eski fiyat, toplu fiyat kademeleri |
| `/mevsim-meyveleri` | O ay mevsiminde olan ürünler |
| `/kampanyalar` | Aktif kampanyalar ve bannerlar |
| `/sepet` | Sepet, kupon, ücretsiz teslimata kalan tutar, araç/motor bilgisi |
| `/odeme` | Adres, mahalle, ödeme yöntemi (kapıda nakit/kart) |
| `/siparis-takip`, `/siparis-takip/[kod]` | Takip kodu ile canlı takip ve harita |
| `/giris`, `/kayit`, `/hesabim` | Müşteri hesabı, adresler, geçmiş siparişler |
| `/hakkimizda`, `/iletisim`, `/konum`, `/sss` | Kurumsal sayfalar, iletişim formu, mağaza konumu |
| `/toplu-siparis` | Esnaf/kurum toplu sipariş talep formu |
| `/sayfa/[slug]` | Hukuki metinler: `mesafeli-satis-sozlesmesi`, `gizlilik`, `iade` |
| `/kurye` | Kurye paneli (müşteri hesabıyla açılmaz) |

### Mobil uygulama (yapım aşamasında)
Müşteri sekmeleri (ana sayfa, ürünler, sepet, siparişler, hesap) ve ayrı bir kurye girişi ile kurye modu. Ayrıntılar [10-mobil-uygulama.md](10-mobil-uygulama.md) içinde.

### Yönetim paneli (`/admin`)
Siparişler, ürünler, kategoriler, reklam ve bannerlar, kuponlar, sayfalar, görseller, iletişim mesajları, toplu sipariş talepleri, kuryeler, yöneticiler ve site ayarları. Panel Türkçedir. Kullanım için [04-yonetim-paneli-kilavuzu.md](04-yonetim-paneli-kilavuzu.md) dosyasına bakın.

## Üç ayrı hesap tipi

Bu kural projenin temelidir. Ayrıntısı [02-mimari.md](02-mimari.md) içinde.

| Tip | Koleksiyon | Kimdir | Panele girer mi |
|---|---|---|---|
| Yönetici | `users` | Dükkân sahibi ve içerik giren kişiler | **Evet, yalnızca bunlar** |
| Müşteri | `customers` | Site ve uygulamada alışveriş yapanlar | Hayır. Panel menüsünde de görünmez. |
| Kurye | `couriers` | Teslimat yapan kuryeler | Hayır. Panelde yalnızca eklenmek ve siparişe atanmak için listelenir. |

Müşteri hesabı ile kurye hesabı tamamen ayrıdır. Aynı e-posta iki tipte ayrı ayrı kayıtlı olabilir ama bunlar iki farklı hesaptır.
