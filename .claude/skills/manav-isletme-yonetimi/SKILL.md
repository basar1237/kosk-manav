---
name: manav-isletme-yonetimi
description: Köşk Manav işletme denetimini baştan sona yürütmek için. Site sağlığı, sorun önceliklendirme, uzman görevlendirme, güvenli iyileştirme ve rapor üretme adımlarını içerir. "İşletmeyi denetle", "haftalık denetim yap", "geliştirme planı çıkar" gibi isteklerde kullanılır.
---

# Manav İşletme Yönetimi: denetim döngüsü

Bu skill bir denetim turunun adımlarını tanımlar. Her tur aynı sırayla yürür.

## 1. Hazırlık

- Git durumunu kontrol et: `git status` ve `git branch --show-current`. Kullanıcının işlenmemiş değişikliklerini ezme.
- Çalışma dalı: `isletme/<tarih>-denetim` gibi yeni bir dal aç. Ana dalda çalışma.
- Yedek: `cd web && pnpm db:backup`. Lokal SQLite yedeği `web/backups/` altına gider.
- Sunucu: `pnpm dev` çalışıyorsa tara, değilse önce başlat.

## 2. Ölçüm

- `pnpm qa`: tip kontrolü, lint ve birim testleri.
- `pnpm audit:site`: sitemap sayfalarının durumu, başlık, açıklama, H1, görsel alt metni, JSON-LD ve yanıt süresi. Rapor `web/reports/` altına yazılır.
- Gerekirse `pnpm test:e2e`: ana sayfa, ürün listesi, sepet ve ödeme sayfası duman testi.

## 3. Önceliklendirme

Her sorun için iki puan ver, 1 ile 5 arası:

- Etki: müşteriye ya da gelire etkisi.
- Aciliyet: ne kadar sık görülüyor, güvenlik riski var mı.

Öncelik = Etki × Aciliyet. Güvenlik riski olan her şey Aciliyet 5 sayılır.

## 4. Görevlendirme

Her sorunu tek bir uzmana ata:

- Tasarım ve mobil deneyim: `ui-ux-tasarimci`
- Fiyat ve piyasa: `piyasa-analisti`
- Ürün, görsel, açıklama: `urun-katalog-yoneticisi`
- Sipariş ve kurye: `teslimat-operasyon-yoneticisi`
- Kod, güvenlik, test: `yazilim-qa-muhendisi`
- SEO ve dönüşüm: `buyume-yoneticisi`

Görev metni şunları içermeli: amaç, kapsam, dokunulacak dosyalar, yasak alanlar (fiyat, sipariş, ödeme), beklenen çıktı.

## 5. Uygulama

- Yalnızca düşük riskli ve geri alınabilir değişiklikleri uygula.
- Fiyat, stok, sipariş, ödeme, iade ve müşteri verisi değişikliklerini uygulama. `docs/ops/onay-kuyrugu.md` dosyasına ekle.
- Her değişikliği küçük bir commit olarak tut, ama commit'i kullanıcı istemeden yapma.

## 6. Doğrulama

- `pnpm qa` yeniden çalıştır.
- Etkilenen sayfa için `pnpm audit:site` ya da ilgili e2e testini çalıştır.
- Bir adım başarısızsa değişikliği geri al (`kalite-kontrol` skill'indeki geri alma adımları).

## 7. Rapor

`docs/ops/denetim-raporu-sablonu.md` şablonunu kullanarak `docs/raporlar/<tarih>-denetim.md` dosyası yaz. Başlıklar şablonda tanımlı. Her "yapıldı" ifadesinin yanında hangi testin geçtiğini yaz.
