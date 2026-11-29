# 11 — Yol Haritası

Öncelik sırası önerilir. Sıra iş ihtiyacına göre değişebilir.

## Yayından önce (zorunlu)

| İş | Açıklama |
|---|---|
| **Hukuki metinler** | `mesafeli-satis-sozlesmesi`, `gizlilik` (KVKK aydınlatma + çerez politikası) ve `iade` sayfaları şu an **şablondur**. Bir avukata yazdırın veya kontrol ettirin. Ön bilgilendirme formu, satıcı bilgileri (unvan, adres, MERSİS/vergi no) ve cayma hakkı istisnası (çabuk bozulan ürünler) eklenmelidir. Sipariş ekranında sözleşme onay kutusu bulunmalıdır. |
| **Gerçek mahalle doğrulaması** | `DEFAULT_NEIGHBORHOODS` listesi örnektir. Osmaniye Merkez'in güncel mahalle listesi (e-Devlet/ilçe belediyesi) ile karşılaştırın ve **fiilen teslimat yapılabilen** mahallelerle sınırlayın. İleride mahalle bazlı teslimat ücreti veya süre eklenebilir. |
| **Mağaza bilgileri** | Site Ayarları'ndaki telefon, WhatsApp, adres ve mağaza koordinatları şu an yer tutucudur. Gerçek değerlerle güncelleyin. |
| **Çerez onayı** | Analitik ve pazarlama betikleri yalnızca onay sonrasında yüklenmeli (bkz. [08](08-analitik-ve-reklam.md)) |
| **Demo hesaplar** | Canlıda silin veya şifrelerini değiştirin |

## Kısa vade

| İş | Not |
|---|---|
| **Online kartla ödeme (iyzico veya PayTR)** | Türkiye'de yaygın ve 3D Secure destekli iki seçenek. Yapılacaklar: sipariş modeline `paymentStatus` (`pending`/`paid`/`failed`/`refunded`) ve `paymentRef` alanları eklenir. Yeni `paymentMethod: "online_card"` eklenir. Checkout önce siparişi `pending_payment` olarak oluşturur, ardından ödeme formu açılır. Sağlayıcının **callback/webhook** ucu (örn. `POST /api/payments/callback`) imzayı doğrulayıp siparişi `pending` durumuna alır ve bildirimleri o anda gönderir. Tartılan ürünlerde (kg) gerçek tutar değişebileceği için **ön provizyon (pre-auth) ve teslimde kapama** tercih edilmelidir. Pazar yeri değil tek satıcı olduğu için standart üye işyeri hesabı yeterlidir. |
| **SMS / WhatsApp bildirimleri** | Müşteride e-posta zorunlu olmadığı için en etkili kanal SMS'tir. Sipariş alındı, yolda (takip linkiyle) ve teslim edildi mesajları gönderilir. Seçenekler: Netgsm, İleti Merkezi, Twilio, WhatsApp Business Cloud API (onaylı şablon mesaj). **Kampanya mesajları** için İYS kaydı ve `marketingConsent` kontrolü zorunludur. Bilgilendirme mesajları (sipariş durumu) İYS dışındadır. `lib/notify.ts` dosyasına yeni bir kanal eklenmesi yeterlidir. |
| **Push bildirimleri** | Mobil uygulamada Expo Notifications kullanılır. `customers` ve `couriers` koleksiyonlarına `pushTokens` alanı eklenir. Orders `afterChange` hook'u müşteriye durum bildirimi, kuryeye "Yeni sipariş atandı" bildirimi gönderir. |
| **Stok yönetimi** | Şu an yalnızca "Stokta" açık/kapalı işareti var. Ürüne `stockQty` alanı eklenir, checkout'ta miktar düşülür ve iptalde geri eklenir. Sıfıra inince ürün otomatik "stokta yok" olur. Az kalan ürünler için yöneticiye uyarı gönderilir. Tartılan ürünlerde hal alımına göre günlük stok girişi yapılır. |
| **Durum geçişi kuralları** | Panelde geri gitme veya "teslim edilmişi iptal" gibi geçişleri sınırlamak. Kurye atanmadan "Yolda" yapılmasını engellemek. |
| **Banner tarih filtresi sunucuda** | `startsAt`/`endsAt` alanlarını erişim kuralına veya bir `banners/active` ucuna taşımak. Böylece süresi dolan reklam hiçbir istemcide görünmez. |
| **Müşteriye özel indirim yönetimi** | `customers` koleksiyonu panelde gizlidir. Yönetici için müşteri listesi ve indirim tanımlama ekranı (özel görünüm veya ayrı sayfa) eklenmeli. |

## Orta vade

- **Teslimat zaman aralığı seçimi** (örn. "18:00–20:00"), özellikle araçla teslimat ve toplu siparişler için
- **Telefon siparişi ekranı:** Panelde fiyat hesabını kullanan hızlı sipariş girişi (`source: "phone"`)
- **Kapıda tartı farkı ve iade:** Teslimde gerçek gramaja veya iade edilen ürüne göre tutar düzeltme ekranı (kurye ve panel)
- **Kurye geliştirmeleri:** Rota ve sıra önerisi, günlük tahsilat özeti (nakit ve POS ayrımı), kurye performans raporu
- **Raporlar:** Günlük/haftalık ciro, en çok satanlar, mahalle bazlı sipariş yoğunluğu
- **Harita kare sağlayıcısı:** Trafik artınca OpenStreetMap genel sunucusu yerine MapTiler veya Stadia
- **Sadakat:** Puan veya "10. siparişte indirim", arkadaş davet kuponu
- **SEO:** Yapılandırılmış veri, sitemap, manifest ve robots hazır ([08-analitik-ve-reklam.md](08-analitik-ve-reklam.md#arama-motorları-seo)). Kalan: Google Business Profile bağlantısı, kategori sayfalarına özgün tanıtım metinleri
- **E-posta servisi:** Gmail SMTP'den alan adı tabanlı bir servise geçiş (SPF/DKIM/DMARC)
- **Otomatik testler:** `shared/pricing.ts` için birim testleri (vitest kurulu), checkout için e2e test (Playwright kurulu)

## Uzun vade

- Osmaniye'nin diğer ilçelerine (Kadirli, Düziçi vb.) genişleme. Bölge bazlı fiyat ve teslimat kuralları gerekir.
- Esnaf/B2B hesapları: Cari hesap, vadeli ödeme, e-fatura/e-arşiv entegrasyonu
- Sponsorlu reklam satışı için gösterim ve tıklama raporu
