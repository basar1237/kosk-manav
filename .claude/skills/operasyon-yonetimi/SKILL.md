---
name: operasyon-yonetimi
description: Köşk Manav sipariş akışını, kurye atamasını ve teslimat süresini salt okunur biçimde izlemek için. Bekleyen ve geciken siparişleri, stokta olmayan ürün satışını ve operasyon raporunu içerir. Sipariş veya kurye operasyonu denetimi istendiğinde kullanılır.
---

# Operasyon yönetimi

## Sipariş akışı

Durumlar sırasıyla: `pending` (alındı), `confirmed` (onaylandı), `preparing` (hazırlanıyor), `on_the_way` (yolda), `delivered` (teslim edildi). Ayrıca `cancelled` (iptal). Kurallar `web/src/collections/Orders.ts` içinde: "Yolda" durumu için önce kurye atanmış olmalı, teslim edilmiş sipariş değiştirilemez, iptal edilen sipariş yeniden açılamaz.

## İzlenecek metrikler

Bekleyen sipariş: `pending` ya da `confirmed` durumunda, oluşturulma zamanından itibaren 15 dakikadan fazla kalan. Bu eşiği işletme yöneticisi değiştirebilir.

Geciken teslimat: `on_the_way` durumunda, `avgDeliveryMinutes` (Site Ayarları, varsayılan 40 dk) değerini aşan sipariş.

Kurye yükü: aynı kuryeye atanmış aktif sipariş sayısı. Üç ve üzeri ise uyarı.

Stok uyarısı: stokta olmayan ürün içeren aktif sipariş ya da sepette kalan stok dışı ürün.

Teslimat süresi: `deliveredAt` ile `createdAt` arasındaki ortalama, günlük ve haftalık.

## Veri erişimi

Salt okunur çalış. Sipariş durumunu, kurye atamasını ya da stok bilgisini değiştirme. Veriyi lokal API üzerinden (`/api/orders`, yetkili oturumla) ya da lokal veritabanı yedeğinden oku. Canlı veritabanına bağlanma.

## Gizlilik

Müşteri adı, telefonu ve adresi raporda yer almaz. Kurye konumu raporda açık koordinat olarak yazılmaz. Sipariş kodu ve durum yeterlidir.

## Rapor

Sayısal özet: toplam sipariş, durum dağılımı, bekleyen ve geciken sayıları, ortalama teslim süresi. Ardından öneriler: kurye sayısı, bölge yoğunluğu, stok uyarılarının iyileştirilmesi.

## Eksik entegrasyonlar

Operasyon tarafında şu an otomatik olmayan işler `docs/ops/eksik-entegrasyonlar.md` dosyasında listelidir. Bunları bu skill'den yeniden tanımlama.
