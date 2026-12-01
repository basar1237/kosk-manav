# Eksik entegrasyonlar ve otomatikleştirilemeyen işler

Bu liste, işletme müdürü sisteminin bugün yapamadığı ya da yalnızca insan onayıyla yapabildiği işleri açıkça gösterir. Her madde için neden ve gereken adım yazılı.

## Dış hizmetlere erişim olmadığı için yapılamayanlar

- **Google Search Console ve Google İşletme Profili:** Sorgu verisi, sitemap gönderimi ve işletme profili düzenlemesi için API bağlantısı yok. Doğrulama kodu (`GOOGLE_SITE_VERIFICATION`) ortam değişkeniyle eklenebiliyor, ama değer Search Console'dan insan tarafından alınmalı.
- **Osmaniye piyasa fiyatları:** Güvenilir ve kullanım şartlarına uygun bir fiyat kaynağı bağlı değil. Hal ve tedarikçi fiyatları için yetkili kaynak ya da yazılı teklif gerekiyor. Bugüne kadar hiçbir fiyat doğrulanmış olarak kaydedilmedi.
- **Google Ads ve Meta reklam hesapları:** Bağlantı yok. Kurulum ve bütçe kararı yöneticide.
- **SMS ve WhatsApp bildirimleri:** Netgsm ve WhatsApp Business ayarları ortam değişkenlerine bağlı. Gerçek gönderim için hesap ve onaylı şablon gerekiyor.

## Kod tarafında henüz olmayanlar

- **Stok miktarı:** Ürünlerde yalnızca açık/kapalı stok durumu var. Miktar takibi roadmap'te (`docs/11-yol-haritasi.md`). Bu olmadan "stok bitti" uyarısı otomatik üretilemez.
- **Online kartla ödeme (iyzico veya PayTR):** Henüz yok. Ödeme doğrulaması içeren akış bu yüzden test edilemiyor.
- **CI (sürekli entegrasyon):** Repoda GitHub Actions iş akışı yok. `pnpm qa` ve `pnpm audit:site` her değişiklikte otomatik çalışmıyor.
- **Hazırlık (staging) ortamı:** Canlı ile aynı ayarlarda ayrı bir test ortamı yok. Değişiklikler önce lokal, sonra canlıya çıkarılıyor.
- **Zamanlanmış denetim:** Haftalık `pnpm audit:site` çalıştırma ve rapor gönderme otomatik değil. Bu bir zamanlanmış görev olarak kurulabilir, ama kurulum yöneticinin onayıyla yapılmalı.
- **Bilinen başarısız e2e testi:** `web/e2e/smoke.spec.ts` içindeki "add to cart → cart → checkout" testi ana dalda da başarısız (ürün kartında "Sepette:" etiketi test tarafından bulunamıyor). Bu değişikliklerden önce de vardı. Düzeltme için ürün kartı (`web/src/components/shop/ProductCard.tsx`) ve test seçicileri birlikte incelenmeli.
- **Mobil uygulama testleri:** `mobile/` yapım aşamasında, denetim ve e2e kapsamında değil.

## Operasyonel sınırlar

- **Yedekleme:** `pnpm db:backup` yalnızca lokal SQLite için çalışır. Canlı Postgres yedeği hosting sağlayıcının sorumluluğunda ve bu sistem tarafından kontrol edilmiyor.
- **Kurye konumu:** Konum yalnızca yetkili uçtan okunabilir. Raporlama bilerek açık koordinat yazmıyor.
- **Müşteri iletişimi:** Kampanya mesajları İYS kaydı ve `marketingConsent` kontrolü gerektirir. Bu kontrol insan onayı olmadan otomatikleştirilmiyor.

## Yönetici onayı gerektiren karar noktaları

Fiyat değişikliği, kupon oluşturma, stok girişi, ödeme ve iade kuralı, müşteri verisine erişim, reklam bütçesi ve canlıya geçiş. Bu işler `docs/ops/onay-kuyrugu.md` üzerinden ilerler.
