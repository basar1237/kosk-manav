---
name: urun-katalogu
description: Köşk Manav ürün kataloğunun kalitesini denetlemek ve yeni ürün eklemek için. Zorunlu alanlar, açıklama standardı, görsel lisans kaydı, kategori düzeni ve mükerrer ürün kontrolünü içerir. Katalog denetimi veya yeni ürün ekleme isteğinde kullanılır.
---

# Ürün kataloğu

## Zorunlu alanlar

Her ürün için şu alanlar dolu olmalı: ad, slug (URL dostu, benzersiz), kategori, birim (kg, adet, demet, kasa, paket), fiyat, stok durumu, kısa açıklama, en az bir görsel. Menşe (origin) önerilir. Ürün `web/src/collections/Products.ts` içinde tanımlı alanlara uyar.

## Açıklama standardı

Açıklama 1 ile 3 cümle. İlk cümle ürünün ne olduğunu söyler. İkinci cümle mevsim, tat ya da kullanım önerisini verir. Üçüncü cümle isteğe bağlı. Her ürün için aynı şablonu tekrar etme; tekrarlayan metin arama motorları ve müşteri için değer taşımaz.

## Görsel kuralları

Yalnızca lisanslı görsel: Pexels lisansı ya da kendi çekimi. Her görsel için `web/seed-images/credits.json` (ya da `pexels/credits.json`) içinde kayıt olmalı. Görsel ürünün kendisini göstermeli, yanlış ürün ya da başka marka görünmemeli. Dosya adı küçük harf ve tire ile olmalı, örneğin `salkim-domates.jpg`.

## Kategori düzeni

Her kategoride en az bir ürün olmalı. Boş kategori menüde gösterilmemeli ya da yayından kaldırılmalı. Mevsim ürünleri `mevsim-meyveleri` sayfasında doğru görünmeli.

## Denetim yöntemi

1. Sunucu çalışıyorsa `pnpm audit:site` çıktısında ürün sayfalarındaki uyarıları oku.
2. Ürün kodunu ve seed verisini (`web/src/seed/`) inceleyerek eksik alanları listele.
3. Mükerrer slug ve benzer adları bul.
4. Bulguları ürün başına tablo halinde değil, sorun türüne göre grupla.

## Yeni ürün ekleme

Yeni ürünü seed verisi ya da admin paneli üzerinden, yalnızca lokal ortamda ekle. Canlı veritabanına doğrudan yazma. Fiyatı onay kuyruğundan geçir. Görsel lisansını kaydet.

## Yasaklar

Fiyat ve stok miktarını değiştirme. Lisanssız görsel ekleme. Ürün adında marka ya da tescilli ad kullanma.
