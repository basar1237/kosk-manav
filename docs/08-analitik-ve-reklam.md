# 08 — Analitik ve Reklam

Sitede dört ölçüm aracı bulunur. Her biri yalnızca ilgili ortam değişkeni doluysa yüklenir. Değişkenler `NEXT_PUBLIC_*` olduğu için **değiştirdikten sonra yeniden deploy** gerekir.

| Araç | Değişken | Ne işe yarar |
|---|---|---|
| Microsoft Clarity | `NEXT_PUBLIC_CLARITY_ID` | Ücretsiz ısı haritası ve oturum kayıtları. Müşterinin nerede takıldığını gösterir. |
| Google Analytics 4 | `NEXT_PUBLIC_GA_ID` (`G-XXXXXXX`) | Trafik kaynakları, dönüşüm, Google Ads ölçümü |
| Meta Pixel | `NEXT_PUBLIC_META_PIXEL_ID` | Instagram ve Facebook reklamlarının dönüşüm ölçümü ve yeniden hedefleme |
| Vercel Analytics | (değişken gerekmez) | `@vercel/analytics`. Vercel panelinden Analytics açılınca sayfa görüntülemeleri görünür. |

> Takip bileşenleri web sayfalarıyla birlikte geliştirilmektedir. Aşağıdaki olay listesi hedeflenen davranıştır, yayına çıkmadan önce test edin.

**Satın alma olayı:** Sipariş başarıyla oluştuğunda (checkout `201` cevabı sonrası) GA4'e `purchase` olayı (`transaction_id` = sipariş no, `value` = toplam, `currency` = `TRY`) ve Meta Pixel'e `Purchase` olayı gönderilir. Bu olaylar Google ve Meta reklamlarında "dönüşüm" olarak kullanılır.

## Microsoft Clarity kurulumu

1. https://clarity.microsoft.com adresine Microsoft, Google veya Facebook hesabıyla girin.
2. **New project** butonuna basın. Name olarak `Köşk Manav`, Website URL olarak canlı alan adını girin (örn. `https://koskmanav.com`).
3. Kurulum ekranında **"Install manually"** seçeneğini seçin. Gösterilen kodda `clarity", "script", "XXXXXXXXXX"` kısmındaki 10 karakterlik kod **proje kimliğidir**. Aynı kimliğe **Settings > Overview > Project ID** yolundan da ulaşabilirsiniz.
4. Vercel'de `NEXT_PUBLIC_CLARITY_ID=XXXXXXXXXX` ekleyin ve yeniden deploy edin.
5. Siteyi birkaç sayfa gezerek açın. Veriler 30 dakika ile 2 saat içinde **Dashboard** ve **Recordings** ekranlarına düşer.
6. İsteğe bağlı: **Settings > Setup > Google Analytics integration** ile GA4 bağlanabilir.
7. **Gizlilik:** Clarity form alanlarını varsayılan olarak maskeler. **Settings > Masking** ayarını "Balanced" veya "Strict" bırakın. Adres ve telefon alanlarının kayıtlarda görünmemesi gerekir.

## Google Analytics 4 kurulumu

1. https://analytics.google.com > **Yönetici** > **Mülk oluştur**. Saat dilimi Türkiye, para birimi TRY olmalı.
2. **Veri akışı > Web** seçin, site adresini girin. Çıkan **Ölçüm kimliği** (`G-XXXXXXX`) `NEXT_PUBLIC_GA_ID` değeri olur.
3. **Yönetici > Etkinlikler** bölümünde `purchase` olayını "Temel etkinlik" (dönüşüm) olarak işaretleyin.
4. Google Ads kullanılacaksa GA4'ü Ads hesabına bağlayın ve dönüşümü içe aktarın.

## Meta Pixel kurulumu

1. https://business.facebook.com > **Events Manager** > **Veri kaynağı bağla** > **Web** > **Pixel** adımlarını izleyin.
2. Pixel adı olarak `Köşk Manav` girin. Çıkan **Pixel ID** (yalnızca rakamlardan oluşur) `NEXT_PUBLIC_META_PIXEL_ID` değeri olur.
3. Kurulum yöntemi sorulursa "manuel" seçin. Kod sitede zaten hazırdır, yalnızca ID gerekir.
4. **Test Events** ekranından sitede bir test siparişi verip `Purchase` olayının geldiğini doğrulayın.
5. Alan adını Business Manager'da doğrulayın: **Brand Safety > Domains**, DNS TXT kaydı ile.

## Site içi reklam alanları (bannerlar)

Bannerlar paneldeki **Kampanya > Reklamlar & Bannerlar** bölümünden yönetilir (`banners` koleksiyonu). Hem kendi kampanyalarınız hem de **sponsorlu reklam** (örn. yerel bir fırın veya kasap) için kullanılabilir.

| Yerleşim (`placement`) | Nerede görünür |
|---|---|
| `hero` | Ana sayfa büyük slider |
| `home_middle` | Ana sayfa orta şerit |
| `category_top` | Kategori sayfası üstü |
| `cart` | Sepet sayfası |
| `app` | Mobil uygulama |

- **Sponsor** alanı reklam verenin adını tutar. **Başlangıç** ve **Bitiş** tarihleri reklamın yayın süresini belirler. Satılan reklamın süresi dolunca yayından kalkması için tarihleri mutlaka girin.
- **Teknik not:** API, aktif bannerları tarihe bakmadan döndürür. Tarih süzmesi sayfa veya uygulama tarafında yapılmalıdır. Bkz. [05-api.md](05-api.md).
- Sponsorlu bannerlarda tıklama ölçümü için bağlantıya UTM parametresi ekleyin. Örn. reklam verenin sitesi için `https://firma.com/?utm_source=koskmanav&utm_medium=banner&utm_campaign=ekim`.
- Reklam verene rapor sunmak gerekirse GA4'te banner tıklamalarını olay olarak izlemek ileride eklenebilir.

## Arama motorları (SEO)

Kodda hazır olanlar (`web/src/components/seo/site.ts` ortak yardımcılardır):

- **`/sitemap.xml`**: Sabit sayfalar, kategoriler, ürünler (görselleriyle) ve CMS sayfaları. Saatte bir tazelenir.
- **`/robots.txt`**: Panel, hesap, sepet ve ödeme sayfaları taranmaz. Ürün görselleri (`/api/media/file/`) taranabilir. Vercel önizleme dağıtımlarında tüm site kapalıdır.
- **Yapılandırılmış veri (JSON-LD)**: İşletme kartı (GroceryStore: adres, konum, çalışma saatleri, logo), WebSite, ürün (fiyat, stok, teslimat ücreti, iade politikası), breadcrumb ve S.S.S.
- **Sayfa etiketleri**: Her sayfada kanonik adres, `og:url` ve paylaşım görseli. Varsayılan görsel `/og-image.png`'dir; ürün ve kategori sayfaları kendi fotoğraflarını kullanır. Site içi arama sonuçları (`/urunler?q=`) dizine girmez.
- **Manifest ve ikonlar**: `/manifest.webmanifest`, Apple ana ekran ikonu. Logo değişirse `public/icon.svg`'yi güncelleyip `node scripts/generate-icons.mjs` çalıştırın.

Yayına aldıktan sonra yapılacaklar:

1. [Google Search Console](https://search.google.com/search-console)'a alan adını ekleyin. "HTML etiketi" yöntemindeki `content` değerini Vercel'de `GOOGLE_SITE_VERIFICATION` olarak tanımlayıp yeniden dağıtın. Bing Webmaster Tools için `BING_SITE_VERIFICATION` kullanılır.
2. Search Console'da **Site haritaları** bölümüne `sitemap.xml` adresini gönderin.
3. Ürün sayfalarından birini **URL denetimi** ve [Zengin Sonuç Testi](https://search.google.com/test/rich-results) ile kontrol edin.
4. İade politikası şemada "teslimden sonra 1 gün, ücretsiz" olarak tanımlıdır (`/sayfa/iade` metnine göre). Politika değişirse `site.ts` içindeki `returnPolicyJsonLd`'yi de güncelleyin.

## KVKK ve çerez notu

- Clarity, GA4 ve Meta Pixel **çerez kullanır ve kişisel veri işler**. KVKK ve Kişisel Verileri Koruma Kurulu'nun çerez rehberi gereği, **zorunlu olmayan (analitik ve pazarlama) çerezler için açık rıza** alınmalıdır.
- Önerilen uygulama: Siteye bir **çerez onay bandı** eklenmeli ve analitik/pazarlama betikleri **ancak onay verildikten sonra** yüklenmelidir. Sepet ve oturum gibi zorunlu çerezler onay gerektirmez.
- **Gizlilik ve KVKK Aydınlatma Metni** (`/sayfa/gizlilik`) içinde bu araçlar, amaçları ve yurt dışına veri aktarımı (Microsoft, Google, Meta sunucuları) açıkça yazılmalıdır. Metin bir hukukçuya kontrol ettirilmelidir.
- Müşteri kaydındaki **"Kampanya bildirimi izni"** (`marketingConsent`) alanı ticari ileti onayıdır (İYS mevzuatı). Bu alan işaretli olmayan müşterilere kampanya e-postası veya SMS gönderilmemelidir.
- Clarity'de form maskeleme açık kalmalıdır.
