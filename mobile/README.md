# Köşk Manav — Mobil Uygulama

Osmaniye Merkez'e online manav siparişi için Expo (SDK 58) + expo-router + TypeScript uygulaması.
Arka uç, `../web` klasöründeki **Payload CMS 3 / Next.js** projesidir (REST API).

- **Müşteri modu** (varsayılan, sekmeler): Ana Sayfa · Kategoriler/Ara · Sepet · Hesabım
- **Kurye modu**: Hesabım ekranının altındaki küçük **"Kurye Girişi"** bağlantısı → ayrı oturum, atanmış siparişler, konum paylaşımı

## Kurulum

```bash
cd mobile
npm install
```

> Paket yöneticisi **npm**'dir (pnpm / workspace değil). Yeni native paket eklerken `npx expo install <paket>` kullanın.

## API adresi (EXPO_PUBLIC_API_URL)

Uygulama, API adresini `EXPO_PUBLIC_API_URL` ortam değişkeninden okur (varsayılan `http://localhost:3000`).

**Gerçek telefonda `localhost` çalışmaz** — telefonun kendisini gösterir. Bilgisayarınızın yerel ağ IP'sini kullanın:

1. Windows'ta `ipconfig` çalıştırın, Wi-Fi bağdaştırıcısının **IPv4 Adresi**'ni bulun (ör. `192.168.1.50`).
2. `.env.example` dosyasını `.env.local` olarak kopyalayıp düzenleyin:
   ```
   EXPO_PUBLIC_API_URL=http://192.168.1.50:3000
   ```
3. Telefon ve bilgisayar **aynı Wi-Fi ağında** olmalı. Windows Güvenlik Duvarı Node.js için izin isterse "Özel ağ"a izin verin.
4. `.env.local` değiştirdikten sonra Metro'yu yeniden başlatın: `npx expo start -c`

Android emülatörde `http://10.0.2.2:3000`, iOS simülatörde `http://localhost:3000` kullanılabilir.

## Expo Go ile çalıştırma

1. Önce web/CMS sunucusunu başlatın (ayrı terminal): `cd ../web && pnpm dev` (gerekirse `pnpm seed` ile demo verisi).
2. Mobil uygulamayı başlatın:
   ```bash
   npx expo start
   ```
3. Telefona **Expo Go** uygulamasını kurun (App Store / Google Play), terminaldeki QR kodu okutun
   (Android: Expo Go içinden, iOS: Kamera uygulamasıyla).

Kullanılan tüm native modüller (expo-secure-store, expo-location, react-native-maps, AsyncStorage) Expo Go'da hazır gelir; geliştirme için ayrı build gerekmez.

## Demo hesaplar

| Rol | E-posta | Şifre |
| --- | --- | --- |
| Müşteri | `musteri@koskmanav.com` | `Musteri1234!` |
| Kurye | `kurye@koskmanav.com` | `Kurye1234!` |

Müşteri ve kurye hesapları **ayrı koleksiyonlardır** (`customers` / `couriers`); biri diğerinin girişinde kullanılamaz.
Kurye panelinde sipariş görmek için CMS'ten (`/admin` → Siparişler) siparişe kurye atayın.

Kupon denemesi: sepette `HOSGELDIN` (seed verisinde tanımlı: ilk siparişe %10, en az 250 ₺). Kampanyalar birleşmez; kupon, sepet kademesi ve müşteriye özel indirimden en yükseği uygulanır.

## Proje yapısı

```
mobile/
├─ app/                      # expo-router ekranları
│  ├─ _layout.tsx            # kök Stack, oturum + katalog yükleme, splash
│  ├─ (tabs)/                # Ana Sayfa, Kategoriler/Ara, Sepet, Hesabım
│  ├─ product/[id].tsx       # ürün detayı, toplu fiyat tablosu
│  ├─ checkout.tsx           # adres, mahalle, kapıda nakit / kapıda kart
│  ├─ order-success.tsx
│  ├─ track/[code].tsx       # durum adımları + harita (10 sn'de bir yenilenir)
│  ├─ orders.tsx, addresses.tsx, auth/login.tsx, auth/register.tsx
│  └─ courier/               # kurye modu (ayrı Stack + ayrı oturum)
├─ src/
│  ├─ api/                   # tipli REST istemcisi (client, catalog, auth, orders, types)
│  ├─ store/                 # zustand: cart (AsyncStorage kalıcı), auth, courier, catalog
│  ├─ components/            # UI parçaları, ProductCard, QuoteSummary, TrackingMap(.web) ...
│  ├─ hooks/                 # useQuote (canlı sepet hesabı), usePolling
│  ├─ utils/                 # format, ürün yardımcıları, bağlantı yönlendirme, güvenli depolama
│  └─ theme.ts               # renkler @shared/constants COLORS'tan türetilir
├─ metro.config.js           # ../web/src/shared klasörünü bundle'a dahil eder
└─ eas.json                  # EAS build profilleri
```

### Web ile ortak kod (`@shared/*`)

`../web/src/shared/constants.ts` ve `pricing.ts` **kopyalanmaz**, doğrudan import edilir:

```ts
import { COLORS, ORDER_FLOW, PAYMENT_METHODS } from '@shared/constants';
import { formatTL, isInSeason } from '@shared/pricing';
```

- `tsconfig.json` → `"@shared/*": ["../web/src/shared/*"]`
- `metro.config.js` → `watchFolders` ile klasör Metro'ya tanıtılır

Fiyat/indirim/teslimat kuralı değişirse yalnızca web tarafındaki `pricing.ts` güncellenir; uygulama bir sonraki bundle'da aynı mantığı kullanır. Sepet tutarı her zaman sunucudaki `/api/orders/quote` ile hesaplanır (ekranda görülen = faturalanan).

## Kontroller

```bash
npm run typecheck                                  # tsc --noEmit
npx expo export --platform android --output-dir dist   # bundle denemesi (sonra dist/ silinebilir)
npx expo-doctor
```

## Kurye konum paylaşımı

- Panelde "Çevrimiçi" anahtarı açılınca `expo-location` ile ön planda konum izlenir ve **10 saniyede bir** `POST /api/couriers/location` gönderilir.
- "Yola Çıktım" denince paylaşım kapalıysa otomatik açılır; müşteri takip ekranında kuryeyi haritada görür.
- Çıkış yapınca `online:false` gönderilir.
- Şu an yalnızca **ön plan** (uygulama açıkken) takip vardır. Uygulama arka plana alınınca gönderim durur; arka plan takibi için `expo-task-manager` + `startLocationUpdatesAsync` ve development build gerekir.

## Mağaza yayını (EAS Build)

1. Expo hesabı açın ve giriş yapın: `npx eas-cli@latest login`
2. Projeyi bağlayın: `npx eas-cli@latest init` (app.json'a `extra.eas.projectId` eklenir)
3. `eas.json` içindeki `EXPO_PUBLIC_API_URL` değerini canlı site adresiyle (**HTTPS**) değiştirin.
   Android release build'leri düz `http://` trafiğine izin vermez.
4. **Google Maps anahtarı (Android):** react-native-maps, Expo Go dışında Android'de Google Maps API anahtarı ister.
   Google Cloud'da "Maps SDK for Android" anahtarı oluşturup `app.json` içine ekleyin:
   ```json
   "android": { "config": { "googleMaps": { "apiKey": "ANAHTARINIZ" } } }
   ```
   iOS'ta Apple Haritalar kullanılır, anahtar gerekmez.
5. Build:
   ```bash
   npx eas-cli@latest build --platform android --profile preview      # test için APK
   npx eas-cli@latest build --platform all --profile production       # mağaza (AAB + IPA)
   ```
6. Mağazaya gönderim:
   ```bash
   npx eas-cli@latest submit --platform android   # Google Play Console hesabı + servis hesabı JSON
   npx eas-cli@latest submit --platform ios       # Apple Developer hesabı (yıllık ücretli)
   ```
7. Küçük JS değişiklikleri için mağaza onayı beklemeden OTA güncelleme: `expo-updates` ekleyip `npx eas-cli@latest update`.

Kimlikler: uygulama adı **Köşk Manav**, slug `kosk-manav`, iOS bundle id / Android paket adı `com.koskmanav.app`, URL şeması `koskmanav://`.
İkon, açılış ekranı ve `logo.png` `assets/images/` altındadır: web logosuyla aynı köşk (yumuşak yeşil `#4caf6f` zemin, beyaz çatı, açık yeşil tente, yaprak, renkli meyveli tezgâh).
