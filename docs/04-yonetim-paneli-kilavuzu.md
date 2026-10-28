# 04 — Yönetim Paneli Kılavuzu (Dükkân Sahibi İçin)

Bu kılavuz teknik bilgi gerektirmez. Panel adresi **siteadresiniz.com/admin**. Lokalde http://localhost:3000/admin.

> Panele yalnızca **Yönetici** hesapları girer. Müşteri ve kurye hesapları panele giremez.

Sol menüde gruplar:
- **Mağaza:** Siparişler, Ürünler, Kategoriler
- **Kampanya:** Reklamlar & Bannerlar, Kuponlar
- **İçerik:** Sayfalar, Görseller
- **Talepler:** İletişim Mesajları, Toplu Sipariş Talepleri
- **Teslimat:** Kuryeler
- **Ayarlar:** Yöneticiler, Site Ayarları

---

## 1. Ürün ekleme

**Mağaza > Ürünler > Yeni oluştur**

**Genel** sekmesi:
| Alan | Ne yazılır |
|---|---|
| Ürün adı | Örn. "Domates" |
| Kategori | Listeden seçin (zorunlu) |
| Satış fiyatı (₺) | Müşterinin ödeyeceği birim fiyat. Örn. `34.9` |
| Eski fiyat (₺) | **İndirim göstermek için.** Satış fiyatından yüksek yazarsanız sitede üstü çizili görünür. İndirim yoksa boş bırakın. |
| Birim | kg / adet / demet / kasa / paket |
| Birim ağırlık (kg) | **Adet, demet, kasa ve paket ürünlerde** bir birimin yaklaşık ağırlığı. Örn. marul 0.5, patates çuvalı 25. Araç veya motor seçimi bu değere göre yapılır, doğru girin. kg ürünlerde dikkate alınmaz. |
| Menşei | Örn. Osmaniye, Anamur |
| Emoji | Görsel yoksa gösterilir |
| Görseller | Bir veya birden fazla fotoğraf (kare fotoğraf en iyi sonucu verir) |
| Açıklama | Kısa ürün açıklaması |

Sağ kenar çubuğu:
- **Yayında:** İşareti kaldırırsanız ürün sitede ve uygulamada görünmez.
- **Stokta:** Ürün bittiğinde işareti kaldırın. Ürün görünmeye devam eder ama sipariş verilemez.
- **Sıra:** Küçük sayı önce listelenir.
- **URL (slug):** Boş bırakın, otomatik oluşur.

### Fiyat ve eski fiyat örneği
Çilek normalde 109,90 ₺, bu hafta 89,90 ₺ olsun: **Satış fiyatı = 89.9**, **Eski fiyat = 109.9**. Kampanya bitince Eski fiyat alanını boşaltın.

### Mevsim ayları (Mevsim & Vitrin sekmesi)
1. **Mevsim ürünü** kutusunu işaretleyin.
2. Açılan **Mevsim ayları** listesinden ayları seçin. Örn. karpuz için Haziran, Temmuz, Ağustos, Eylül.
3. Ürün bu aylarda **"Mevsim Meyveleri"** bölümünde ve `/mevsim-meyveleri` sayfasında **kendiliğinden** görünür. Ay bitince oradan düşer. Elle bir şey yapmanız gerekmez.

Aynı sekmede:
- **Çok satanlarda göster:** Ana sayfadaki vitrine alır.
- **Rozet:** Ürün kartında küçük etiket. Örn. "Yerli", "Organik", "Yeni", "Esnafa".

### Toplu fiyat kademeleri (Toplu Alım sekmesi)
Müşteri belli bir miktarı geçince birim fiyat **otomatik** düşer.

Örnek, Domates (normal 34,90 ₺/kg):
| En az miktar | Birim fiyat (₺) |
|---|---|
| 10 | 29.90 |
| 20 | 27.50 |

Bu tanımla 12 kg alan müşteri kilosunu 29,90 ₺'den, 25 kg alan 27,50 ₺'den öder. Kademe fiyatı satış fiyatından düşük olmalıdır, değilse dikkate alınmaz.

---

## 2. Kategoriler

**Mağaza > Kategoriler:** Ad, emoji, görsel, açıklama, kart rengi (örn. `#e9f7ef`) ve sıra. Kategori sayfasının adresi `/kategori/<slug>` olur.

---

## 3. Reklam / banner ekleme

**Kampanya > Reklamlar & Bannerlar > Yeni oluştur**

| Alan | Açıklama |
|---|---|
| Başlık / Alt başlık | Banner üzerindeki yazılar |
| **Yerleşim** | Nerede görüneceği. **Ana sayfa slider** (büyük, `hero`), **Ana sayfa orta şerit** (`home_middle`), **Kategori sayfası üstü** (`category_top`), **Sepet sayfası** (`cart`), **Mobil uygulama** (`app`) |
| Görsel | Önerilen boyut 1600×600. Görsel yoksa emoji ve arka plan rengi kullanılır. |
| Buton yazısı / Bağlantı | Örn. "Mevsimdekiler" → `/mevsim-meyveleri`. Site içi adresler `/` ile başlar. |
| Arka plan / Yazı rengi | Hex kodu, örn. `#0f3d2e` ve `#ffffff` |
| **Sponsor / reklam veren** | Banner başka bir firmanın reklamıysa firma adını yazın. Takip ve faturalama için kullanılır. |
| **Başlangıç / Bitiş** | Reklamın yayın tarihleri. Süreli kampanyalarda doldurun. |
| Aktif | İşareti kaldırınca anında yayından kalkar |
| Sıra | Slider'daki sırası |

İpucu: Biten bir kampanyayı silmeyin, **Aktif** işaretini kaldırın. İleride tekrar kullanabilirsiniz.

---

## 4. Kupon

**Kampanya > Kuponlar > Yeni oluştur**

| Alan | Açıklama |
|---|---|
| Kod | Örn. `YAZ20`. Küçük harf yazsanız bile büyük harfe çevrilir. |
| Tür | **Yüzde (%)** veya **Sabit (₺)** |
| Değer | Örn. 10 (%10) veya 50 (50 ₺) |
| En az sepet (₺) | Kuponun geçerli olacağı en düşük sepet tutarı |
| Son geçerlilik | Bu tarihten sonra kupon reddedilir |
| Toplam kullanım limiti | 0 sınırsız demektir. Örn. 100 yazarsanız ilk 100 kullanımdan sonra kapanır. |
| Kullanım | Otomatik sayılır, elle değiştirmeyin |
| Sadece ilk siparişte | Daha önce sipariş vermiş üyeye veya telefon numarasına geçmez |

**Önemli kural: indirimler birleşmez.** Kupon, sepet tutarı indirimi (%5/%10) ve müşteriye özel indirim arasından **müşteriye en çok kazandıran tek indirim** uygulanır. Örneğin 3.000 ₺'lik sepette %10 sepet indirimi 300 ₺ eder. Müşteri `KOSK50` kuponunu girse bile 300 ₺ indirim uygulanır, kupon kullanılmış sayılmaz.

Hazır kuponlar: `HOSGELDIN` (ilk siparişe %10) ve `KOSK50` (600 ₺ üzeri 50 ₺).

**Müşteriye özel indirim:** Bu alan şu an panel menüsünde görünmez (müşteriler gizli). Bir müşteriye kalıcı yüzde indirim tanımlamak için geliştiriciden yardım isteyin. Alan `customers.discountPercent`, en fazla %50.

---

## 5. Siparişler ve kurye atama

**Mağaza > Siparişler.** En yeni sipariş en üsttedir. Sipariş no, müşteri adı veya telefonla arama yapılabilir.

Yeni sipariş gelince size **e-posta** gelir. Telegram kuruluysa telefonunuza da mesaj düşer. E-postadaki **"Panelde aç"** butonu sizi siparişler listesine götürür.

### Sipariş durumları
| Durum | Kim değiştirir | Anlamı |
|---|---|---|
| **Sipariş Alındı** | Otomatik | Yeni geldi |
| **Onaylandı** | Siz | Siparişi gördünüz, gerekirse müşteriyi aradınız |
| **Hazırlanıyor** | Siz | Poşetleniyor |
| **Yolda** | Kurye (uygulamadan) veya siz | Kurye yola çıktı. Müşteri haritada kuryeyi görür. |
| **Teslim Edildi** | Kurye veya siz | Teslim edildi, ödeme alındı. Teslim zamanı otomatik yazılır. |
| **İptal Edildi** | Siz | İptal |

Durumu her değiştirdiğinizde müşteriye e-posta gider (sipariş verirken e-posta yazdıysa). "Teslim Edildi" ve "İptal Edildi" durumlarında size de bildirim gelir. Her değişiklik **Durum geçmişi** alanına saatiyle kaydedilir.

### Kurye atama
1. Siparişi açın.
2. Sağdaki **Kurye** alanından kuryeyi seçin.
3. **Teslimat aracı** alanını kontrol edin. Sistem ağırlığa göre **Motor Kurye** veya **Araçla Teslimat** seçer. 25 kg ve üzeri siparişleri araçlı bir kuryeye verin.
4. Durumu **Hazırlanıyor** yapıp kaydedin.
5. Kurye siparişi kendi ekranında görür. Yola çıkınca "Yolda" yapar, teslim edince "Teslim Edildi" yapar.

Kurye atamak siparişi otomatik olarak "Yolda" yapmaz. Bunu kurye başlatır.

### Telefonla gelen sipariş
Telefonla gelen siparişi şimdilik sitedeki sipariş ekranından müşteri adına girin. Böylece fiyat ve indirim doğru hesaplanır. Panelde elle sipariş oluşturmak mümkündür ama tutarları siz yazmanız gerekir, önerilmez.

---

## 6. Kuryeler

**Teslimat > Kuryeler > Yeni oluştur:** Ad soyad, telefon, e-posta, şifre, araç (Motor veya Araba/Kamyonet), plaka.

- Kurye bu e-posta ve şifreyle **`/kurye`** sayfasına veya mobil uygulamanın **kurye girişine** girer. **Panele giremez.**
- **Çevrimiçi** ve **Son konum** alanlarını kurye uygulaması günceller. Bu alanlar yalnızca okunur.
- İşten ayrılan kuryenin kaydını silin veya şifresini değiştirin.

---

## 7. Site Ayarları

**Ayarlar > Site Ayarları**

**Mağaza** sekmesi: mağaza adı, üst duyuru şeridi, telefon, WhatsApp (`905xxxxxxxxx` biçiminde, boşluksuz), iletişim e-postası, adres, çalışma saatleri, **mağaza enlem/boylam** (takip haritasında mağaza noktası), sosyal medya linkleri ve uygulama mağazası linkleri.

> Enlem ve boylamı bulmak için Google Maps'te dükkânın üzerine sağ tıklayın. İlk satırdaki sayılar enlem ve boylamdır (örn. `37.0742, 36.2478`).

**Teslimat & Fiyat** sekmesi:
| Alan | Varsayılan |
|---|---|
| Minimum sipariş (₺) | 250 |
| Motor: ücretsiz teslimat eşiği (₺) | 750 |
| Motor teslimat ücreti (₺) | 39,90 |
| Bu ağırlığın üstü araçla gider (kg) | 25 |
| Araç teslimat ücreti (₺) | 89,90 |
| Araç: ücretsiz teslimat eşiği (₺) | 2.500 |
| Sepet tutarına göre indirim kademeleri | 1.500 ₺ → %5, 3.000 ₺ → %10 |
| Ortalama teslim süresi (dk) | 40. Takip ekranında gösterilir. |
| **Sipariş alımı açık** | İşareti kaldırırsanız yeni sipariş **alınmaz** (tatil, stok sayımı, yoğunluk) |

Üst duyuru şeridindeki "750₺ üzeri ücretsiz" gibi metinler elle yazılır. Fiyatları değiştirince bu metni de güncelleyin.

### Mahalleler
Aynı sekmedeki **Teslimat yapılan mahalleler** listesi, sipariş ekranındaki mahalle seçeneklerini belirler. Listede olmayan mahalleden sipariş **kabul edilmez**. Mahalle eklemek için "Satır ekle" butonunu kullanın. Teslimat yapmadığınız mahalleyi listeden silin.

> Hazır liste örnektir. Osmaniye Merkez'deki gerçek mahalle adlarını ve teslimat yapabildiğiniz bölgeyi kontrol edip düzenleyin.

**Bildirim** sekmesi: **Sipariş bildirimi gidecek e-postalar.** Yeni sipariş, iletişim mesajı ve toplu sipariş talebi bu adreslere gider. Varsayılan adres `basaryldrm1237@gmail.com`. Birden fazla adres ekleyebilirsiniz.

---

## 8. Sayfalar ve formlar

- **İçerik > Sayfalar:** Hakkımızda, SSS (soru-cevap listesi), Mesafeli Satış Sözleşmesi, Gizlilik/KVKK, İade. Adresleri `slug` alanından gelir (örn. `/sayfa/iade`). **Hukuki metinler şablondur, yayın öncesi avukata kontrol ettirin.**
- **Talepler > İletişim Mesajları:** Sitedeki iletişim formundan gelenler. Dönüş yapınca durumu "Dönüş yapıldı" yapın.
- **Talepler > Toplu Sipariş Talepleri:** Restoran, kafe ve otel talepleri. Durumu sırasıyla "Teklif verildi", "Anlaşıldı" veya "Olmadı" olarak güncelleyin.

## 9. Yönetici ekleme

**Ayarlar > Yöneticiler > Yeni oluştur:** Ad, e-posta, şifre. Bu kişi panelin tamamına erişir. Yalnızca güvendiğiniz kişileri ekleyin. Demo hesabın (`admin@koskmanav.com` / `Kosk1234!`) şifresini canlıya çıkmadan **değiştirin** veya hesabı silin.
