# Fiyat araştırması kayıtları

`fiyat-kayitlari.csv` dosyasına her fiyat gözlemi bir satır olarak eklenir. Fiyat kaydı olmadan satış fiyatı önerisi yapılmaz.

Sütunlar:

- tarih: gözlemin yapıldığı gün (YYYY-AA-GG)
- urun: ürün adı, katalogdaki adla aynı
- birim: kg, adet, demet, kasa ya da paket
- kaynak: kaynağın adı (hal, tedarikçi, satıcı)
- kaynak_url: varsa kaynağın adresi, yoksa boş
- alis_fiyati: toptan ya da tedarikçi alış fiyatı (TL), gözlem yoksa boş
- gozlem_fiyati: piyasadaki satış gözlemi (TL)
- dogrulama_durumu: dogrulandi (en az iki bağımsız kaynak ya da yazılı teklif), dogrulanamadi, tek_kaynak
- not: fire, mevsim, kalite gibi açıklamalar

Fiyatlar TL cinsinden ve KDV dahil ya da hariç olarak not edilir. Bu bilgi `not` sütununa yazılır.
