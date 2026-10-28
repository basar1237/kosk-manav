# 10 — Mobil Uygulama

> **Durum:** `mobile/` klasörü şu an geliştirilmektedir. Bu yazı yazılırken klasörde yalnızca Expo şablonu vardı (Expo SDK 58, expo-router, rotalar `mobile/src/app/` altında). Aşağıdaki ekranlar ve yapılandırma **hedef tasarımı** anlatır, doğrulanmış değildir. Uygulama tamamlanınca bu belge güncellenmelidir.

## Mimari

- **Expo + expo-router** (dosya tabanlı yönlendirme), TypeScript
- Ayrı bir backend yoktur. Web'deki Payload API'si kullanılır (`EXPO_PUBLIC_API_URL`).
- **Ortak kod:** `web/src/shared/` (fiyat hesabı `computeQuote`, sabitler, renkler) Metro'nun `watchFolders` ayarıyla doğrudan import edilir. Sepetteki tutar web ile birebir aynı mantıkla hesaplanır. Kesin tutarı yine `POST /api/orders/checkout` belirler.
- Oturum: Login cevabındaki `token` cihazın güvenli deposunda saklanır ve her istekte `Authorization: JWT <token>` başlığıyla gönderilir. Müşteri token'ı 30 gün, kurye token'ı 7 gün geçerlidir.

### İki mod, iki ayrı hesap
| Mod | Giriş | Ekranlar (planlanan) |
|---|---|---|
| **Müşteri** (varsayılan) | `/api/customers/login` (misafir alışveriş de mümkün) | Sekmeler: Ana sayfa (`app` yerleşimli bannerlar, mevsim meyveleri, çok satanlar), Ürünler/Arama, Sepet, Siparişlerim + takip haritası, Hesabım (adresler) |
| **Kurye** | Ayrı "Kurye girişi" ekranı, `/api/couriers/login` | Atanan siparişler, "Yola çıktım" / "Teslim ettim", arka planda konum gönderimi (`POST /api/couriers/location`), çevrimiçi/çevrimdışı anahtarı |

Müşteri hesabıyla kurye moduna girilemez, kurye hesabıyla da müşteri moduna girilemez (bkz. [02-mimari.md](02-mimari.md)). Kullanılacak uçlar [05-api.md](05-api.md) içinde listelenmiştir. Sipariş verirken `source: "app"` gönderilir.

## Geliştirme: Expo Go ile çalıştırma

1. Web backend'ini çalıştırın: `cd web && pnpm dev`
2. Telefon ile bilgisayar **aynı Wi-Fi ağına** bağlı olmalı. Bilgisayarın yerel IP adresini öğrenin (Windows'ta `ipconfig` > IPv4, örn. `192.168.1.34`).
3. `mobile/.env` dosyasını oluşturun:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.34:3000
   ```
   `localhost` yazmayın, telefon kendi kendine bağlanmaya çalışır. Android emülatörde `http://10.0.2.2:3000` kullanılır.
4. Uygulamayı başlatın:
   ```bash
   cd mobile
   npm install        # mobile klasöründe kullanılan paket yöneticisiyle
   npx expo start
   ```
5. Telefona **Expo Go** uygulamasını kurun (App Store / Google Play) ve terminaldeki QR kodu okutun. iPhone'da Kamera uygulaması, Android'de Expo Go içindeki tarayıcı kullanılır.
6. Windows Güvenlik Duvarı Node.js için izin isterse "Özel ağlar" seçeneğine izin verin.

Notlar:
- Paket eklerken her zaman `npx expo install <paket>` kullanın. Bu komut SDK ile uyumlu sürümü seçer.
- Kurye modunda arka planda konum ve bazı yerel modüller **Expo Go'da sınırlı** çalışır. Bunlar için development build gerekir: `npx expo run:android` veya EAS `development` profili.
- Canlı API'ye karşı test için `EXPO_PUBLIC_API_URL=https://koskmanav.com` yazmak yeterlidir.

## Mağaza build'i: EAS

1. https://expo.dev üzerinde hesap açın. Ardından:
   ```bash
   npm i -g eas-cli
   eas login
   cd mobile
   eas build:configure      # eas.json oluşturur
   ```
2. `app.json` içindeki şablon değerlerini **yayından önce** değiştirin:
   - `name`: `Köşk Manav`, `slug`: `kosk-manav`, `scheme`: `koskmanav`
   - `ios.bundleIdentifier` ve `android.package`: örn. `com.koskmanav.app`. **Mağazaya çıktıktan sonra değiştirilemez.**
   - İkon, splash ve adaptive icon görselleri, marka renkleri (`#0f3d2e`)
   - Konum izni açıklamaları (iOS `NSLocationWhenInUseUsageDescription` ve kurye için arka plan izni). Türkçe ve amacı açıkça yazılmalıdır, örn. "Siparişi teslim ederken müşterinin sizi haritada görebilmesi için konumunuz kullanılır."
3. `eas.json` profillerinde ortam değişkenini tanımlayın:
   ```json
   {
     "build": {
       "preview":    { "distribution": "internal", "env": { "EXPO_PUBLIC_API_URL": "https://koskmanav.com" } },
       "production": { "autoIncrement": true,       "env": { "EXPO_PUBLIC_API_URL": "https://koskmanav.com" } }
     }
   }
   ```
4. Build alın:
   ```bash
   eas build -p android --profile preview      # test için APK/internal
   eas build -p android --profile production   # Play Store için AAB
   eas build -p ios --profile production       # App Store için
   ```
5. Mağazaya gönderin: `eas submit -p android` ve `eas submit -p ios`.
6. Yalnızca JS değişikliklerinde mağaza onayı beklemeden güncelleme göndermek için `eas update` (EAS Update) kullanılabilir.

## Mağaza notları

**Google Play**
- Geliştirici hesabı tek seferlik 25 USD'dir. Yeni kişisel hesaplarda yayından önce **kapalı test zorunluluğu** vardır (en az 12 test kullanıcısı, 14 gün). Bu süreyi planlayın. Kurumsal (şirket) hesapta bu şart uygulanmaz.
- **Arka plan konum** izni Play politikasında özel beyan ve video gerektirir. Kurye uygulaması dışında arka plan konumu istemeyin.
- Veri güvenliği formunda konum, ad, telefon ve adres toplandığını beyan edin.

**Apple App Store**
- Apple Developer Program yıllık 99 USD'dir. Şirket adına yayın için D-U-N-S numarası gerekir.
- Uygulama içinde **hesap silme** imkânı zorunludur. Müşteri kendi kaydını `DELETE /api/customers/:id` ile silebilir (yetki kuralı izin veriyor). Bu işlem için Hesabım ekranına bir buton eklenmelidir.
- Fiziksel ürün satışı olduğu için Apple uygulama içi satın alma zorunluluğu **uygulanmaz**. Kapıda ödeme sorun değildir.
- İnceleme için App Review notlarına demo müşteri ve kurye hesabı yazın.
- Müşteri ve kurye işlevleri aynı uygulamadaysa inceleme notunda kurye modunu açıklayın. Apple veya Google sorun çıkarırsa kurye uygulaması ayrı bir uygulama olarak yayınlanabilir.

**Her iki mağaza:** Gizlilik politikası URL'si (`https://koskmanav.com/sayfa/gizlilik`) ve destek URL'si (`/iletisim`) gerekir. Yayın sonrasında mağaza linklerini panelde **Site Ayarları > Uygulama mağaza linkleri** alanına girin.
