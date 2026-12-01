---
name: ui-ux-denetimi
description: Köşk Manav sitesinin mobil öncelikli UI ve UX denetimini yapmak için. Ürün kartları, dokunma alanları, kontrast, boşluk, navigasyon ve sepet/ödeme akışının müşteri gözüyle kontrolünü içerir. Tasarım denetimi veya görünüm iyileştirmesi istendiğinde kullanılır.
---

# UI/UX denetimi

## Kontrol listesi

Her sayfa için telefon genişliğinde (360 px) ve masaüstünde kontrol et.

Ürün kartları: fiyat ve birim (kg, adet, demet) okunuyor mu? Stok dışı ürün açıkça belli mi? Görsel kırpılmadan görünüyor mu? Sepete ekle düğmesi en az 44 px yüksekliğinde mi?

Sepet ve ödeme: toplam tutar her zaman görünür mü? Minimum sipariş ve teslimat ücreti açık mı? Kapıda ödeme seçeneği net mi? Form alanlarında doğru klavye türü (telefon için sayısal) var mı?

Navigasyon: üst menü mobilde kolay açılıyor mu? Geri dönüş yolu her yerde var mı? Arama sonuçları boşsa kullanıcı yönlendiriliyor mu?

Renk ve tipografi: metin kontrastı en az 4.5:1 mi? Başlık, alt başlık ve gövde metin arasında net bir hiyerarşi var mı? Marka renkleri `web/src/theme.ts` ile tutarlı mı?

Boşluk ve karmaşıklık: bir ekranda birden fazla birincil düğme var mı? Gereksiz bilgi veya süs öğesi var mı?

## Yöntem

1. `pnpm dev` ile sunucuyu başlat ya da `pnpm audit:site` raporunu oku.
2. Her kontrol maddesi için sayfa yolunu, sorunu ve önerilen düzeltmeyi not et.
3. Bulguları kritik, yüksek, orta, düşük olarak sırala.
4. Düzeltmeleri yalnızca görünüm katmanında yap. Sepet, fiyat ve sipariş mantığına dokunma.
5. `pnpm qa` çalıştır. Ekran görüntüsü gerekiyorsa Playwright ile mobil ve masaüstü boyutunda al.

## Yasaklar

Yeni UI kütüphanesi ekleme. Lisanssız görsel kullanma. Marka adı ya da logosu taklit etme.
