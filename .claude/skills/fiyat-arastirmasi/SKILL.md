---
name: fiyat-arastirmasi
description: Osmaniye'deki sebze ve meyve alış ve satış fiyatlarını kaynaklı, tarihli ve doğrulanmış biçimde araştırmak için. Fiyat kaydı tutma, kâr marjı ve fire hesabı, fiyat değişikliği önerisi ve onay kuyruğuna yazma adımlarını içerir.
---

# Fiyat araştırması

## Temel ilke

Bir fiyat ancak kaynağı, tarihi ve doğrulama durumu kayıtlıysa kullanılabilir. Tahmin edilen fiyat "doğrulanamadı" olarak işaretlenir ve satış fiyatına girmez.

## Kaynak sırası

Güvenilirlikten yükseğe doğru: resmi hal ya da belediye fiyat listeleri, toptancı ve tedarikçi yazılı teklifleri, birden fazla yerel satıcıdan alınan gözlemler, sosyal medya ve forum paylaşımları (yalnızca yön göstermek için, fiyat olarak değil).

En az iki bağımsız kaynak ya da bir yazılı tedarikçi teklifi olmadan bir fiyat "doğrulanmış" sayılmaz.

## Kayıt

Her fiyat için `data/fiyat-arastirmasi/fiyat-kayitlari.csv` dosyasına bir satır ekle. Sütunlar: tarih, urun, birim, kaynak, kaynak_url, alis_fiyati, gozlem_fiyati, dogrulama_durumu, not. Alış ve gözlem fiyatlarını ayrı sütunda tut.

## Satış fiyatı hesabı

Satış fiyatı için şu sırayı izle, hiçbir adımı atlama:

1. Fire payı: alış fiyatı × (1 + fire oranı). Fire oranını ürün ve mevsime göre ayrı tanımla.
2. Operasyon payı: kurye, ambalaj, tartı ve kira payını kg ya da birim başına dağıt.
3. Hedef kâr marjı: yönetici tarafından belirlenen oran.
4. Sonuç: yuvarlanmış satış fiyatı. Rakip gözlemi bu fiyatın makul aralıkta olup olmadığını kontrol etmek için kullanılır, fiyatı belirlemez.

Hesabı her ürün için CSV'ye değil, onay kuyruğu girişine yaz. Hesap adımlarını göster ki yönetici kontrol edebilsin.

## Onay kuyruğu

Önerilen her fiyat değişikliğini `docs/ops/onay-kuyrugu.md` dosyasına şu bilgilerle ekle: ürün, mevcut fiyat, önerilen fiyat, gerekçe, kaynaklar ve tarihleri, risk notu. Durum "onay bekliyor" olarak başlar. Yönetici onaylamadan hiçbir fiyat sitede değiştirilmez.

## Yasaklar

Doğrulanmamış fiyatı müşteriye ya da rapora gerçek piyasa fiyatı olarak sunma. Fiyatı otomatik olarak satış fiyatına dönüştürme. Rakip sitelerden veri kazımak için kullanım şartlarına aykırı yöntem kullanma.
