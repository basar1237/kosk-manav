# 09 — Vercel'de Yayına Alma

Hedef mimari: **Vercel** (Next.js + Payload), **Neon Postgres** (Vercel Marketplace üzerinden), **Vercel Blob** (görseller), Gmail SMTP ve kendi alan adınız.

> **Plan notu:** Vercel'in ücretsiz Hobby planı yalnızca kişisel ve ticari olmayan kullanım içindir. Satış yapan bir site için **Pro** plan gerekir. Neon ve Blob'un ücretsiz katmanları başlangıç için yeterlidir.

## 0. Ön koşullar

- Kod GitHub'da olmalı (Vercel GitHub'dan çeker).
- Lokalde `cd web && pnpm build` hatasız tamamlanmalı.
- Bilgisayarda pnpm ve Node 22 veya üstü kurulu olmalı. Migration üretmek için gerekir.

## 1. Vercel projesini oluşturun

1. https://vercel.com/new > GitHub reposunu seçin.
2. **Root Directory: `web`** seçin. Bu adım önemlidir, repo kökünde `mobile/` da bulunur.
3. Framework olarak **Next.js** otomatik algılanır. Install Command boş kalabilir, Vercel `pnpm-lock.yaml` dosyasını görüp pnpm kullanır.
4. Build Command'ı şimdilik değiştirmeyin. 4. adımda ayarlanacak.
5. **Settings > General > Node.js Version:** 22.x veya 24.x
6. **Settings > Functions > Region:** Türkiye'ye yakın olduğu için **Frankfurt (`fra1`)** seçin.

İlk deploy veritabanı olmadığı için hata verebilir. Bu normaldir, aşağıdaki adımlardan sonra yeniden deploy edilecek.

## 2. Neon Postgres (Marketplace)

1. Vercel projesi > **Storage** > **Create Database** > **Neon** (Serverless Postgres) > ücretsiz plan.
2. **Region:** AWS **Frankfurt (eu-central-1)**. Fonksiyon bölgesiyle aynı olmalı.
3. Projeye bağlayın (**Connect Project**), ortam olarak Production, Preview ve Development seçin. Neon `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` ve `PG*` değişkenlerini otomatik ekler. Uygulama **`DATABASE_URL`** kullanır. `postgresql://` ile başladığı için Postgres adaptörü kendiliğinden seçilir.
4. **Preview ortamları için önemli:** Preview deploy'ları da migration çalıştıracağı için canlı veritabanına bağlanmamalıdır. Neon entegrasyon ayarlarında "Preview branch per deployment" seçeneğini açın. Bu seçenek yoksa Neon konsolunda `preview` adında bir branch açıp Vercel'de **Preview** ortamının `DATABASE_URL` değerini o branch'e yönlendirin.

## 3. Vercel Blob (görseller)

Vercel'in dosya sistemi salt okunurdur. Blob olmadan panelden görsel yüklenemez.

1. Vercel projesi > **Storage** > **Create** > **Blob** > ad olarak `kosk-manav-media` girin.
2. Projeye bağlayın. `BLOB_READ_WRITE_TOKEN` otomatik eklenir ve `media` koleksiyonu Blob'a yazmaya başlar.

## 4. Veritabanı migration'ları (güvenli prosedür)

Lokal SQLite şemayı geliştirme modunda kendiliğinden günceller. **Canlı Postgres'te bu yapılmaz.** Şema değişiklikleri migration dosyalarıyla taşınır.

**Kural:** Canlıda `PAYLOAD_DB_PUSH` değişkeni ya hiç tanımlanmaz ya da `false` olur. Push ile değişmiş bir veritabanında migration çalıştırmak, Payload'un etkileşimli onay istemesine ve build'in takılmasına yol açar.

### 4a. İlk migration'ı üretin (bir kez)

Migration dosyaları **Postgres adaptörüyle** üretilmelidir. Bu yüzden komut çalışırken `DATABASE_URL` bir Postgres adresini göstermelidir. Canlı veritabanını kullanmayın. Neon'da **`dev`** adında bir branch açın (Neon konsolu > Branches > New branch) ve onun bağlantı adresini kullanın.

PowerShell:
```powershell
cd web
$env:DATABASE_URL="postgresql://...neon-dev-branch.../neondb?sslmode=require"
pnpm payload migrate:create initial
Remove-Item Env:DATABASE_URL
```

Git Bash / macOS / Linux:
```bash
cd web
DATABASE_URL="postgresql://...neon-dev-branch.../neondb?sslmode=require" pnpm payload migrate:create initial
```

Bu komut `web/src/migrations/` altında `<tarih>_initial.ts`, `<tarih>_initial.json` ve `index.ts` dosyalarını oluşturur. Oluşan dosyaları kontrol edin ve **git'e commit'leyin**.

Doğrulama için aynı dev branch'e migration'ı uygulayın:
```bash
DATABASE_URL="postgresql://...dev..." pnpm payload migrate
DATABASE_URL="postgresql://...dev..." pnpm payload migrate:status
```

### 4b. Build sırasında migration

Vercel > **Settings > Build and Deployment > Build Command** (Override açık):

```bash
pnpm payload migrate && pnpm build
```

Her deploy'da henüz uygulanmamış migration'lar çalışır, uygulanmış olanlar atlanır. Migration hata verirse build durur ve eski sürüm yayında kalır. Bu davranış güvenlidir.

### 4c. Sonraki şema değişiklikleri

Bir koleksiyona alan eklediğinizde veya değiştirdiğinizde:
1. Lokalde SQLite ile geliştirin ve test edin.
2. `DATABASE_URL` Neon dev branch'ini gösterirken `pnpm payload migrate:create <kisa-ad>` çalıştırın (örn. `add-product-stock`).
3. Oluşan dosyayı inceleyin. **Kolon silme veya yeniden adlandırma** varsa veri kaybına yol açmadığından emin olun.
4. `pnpm generate:types` çalıştırın. Ardından migration dosyalarını ve tipleri commit'leyin.
5. Push edin. Önce Preview deploy (ayrı branch) migration'ı dener, sonra Production'a geçin.

Ek önlemler:
- Büyük bir değişiklikten önce Neon konsolunda canlı branch'ten bir **yedek branch** oluşturun. Neon zamana göre geri dönmeyi de (point-in-time restore) destekler.
- **Lokal SQLite üzerinde `pnpm payload migrate` çalıştırmayın.** Migration dosyaları Postgres SQL'i içerir.
- Alternatif olarak migration'lar sunucu açılışında da çalıştırılabilir (Postgres adaptörünün `prodMigrations` seçeneği). Şu an yapılandırılmamıştır. Build komutu yöntemi daha şeffaftır.

## 5. Ortam değişkenleri

Vercel > **Settings > Environment Variables** (Production; gerekirse Preview için ayrı değer):

| Değişken | Değer |
|---|---|
| `DATABASE_URL` | Neon ekler |
| `BLOB_READ_WRITE_TOKEN` | Blob ekler |
| `PAYLOAD_SECRET` | Yeni, uzun rastgele değer (lokaldekini kullanmayın). Üretmek için: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NEXT_PUBLIC_SERVER_URL` | Önce `https://<proje>.vercel.app`, alan adı bağlanınca `https://koskmanav.com` (sonda `/` olmadan) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Bkz. [07-bildirimler.md](07-bildirimler.md) |
| `ORDER_NOTIFY_EMAIL` | `basaryldrm1237@gmail.com` |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | İsteğe bağlı |
| `NEXT_PUBLIC_CLARITY_ID` / `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_META_PIXEL_ID` | İsteğe bağlı, bkz. [08-analitik-ve-reklam.md](08-analitik-ve-reklam.md) |
| `PAYLOAD_DB_PUSH` | **Eklemeyin** (veya `false`) |

Değişken ekledikten veya değiştirdikten sonra **Deployments > son deploy > Redeploy** yapın. `NEXT_PUBLIC_*` değerleri build anında koda gömülür.

## 6. İlk deploy ve ilk yönetici

1. Redeploy edin. Build loglarında `payload migrate` adımının migration'ları uyguladığını görün.
2. `https://<adres>/admin` sayfasını açın. Veritabanında yönetici yoksa Payload **"İlk kullanıcıyı oluştur"** ekranını gösterir. Burada **gerçek** e-posta ve güçlü bir şifreyle yönetici hesabını açın. Bu hesap `users` koleksiyonuna yazılır.
3. Panelden **Site Ayarları**'nı açıp kaydedin (mağaza konumu, telefon, mahalleler, bildirim e-postaları).
4. Kategori ve ürünleri girin.

**Örnek veriyle başlamak isterseniz** (isteğe bağlı): Lokalden canlı `DATABASE_URL` ile `pnpm seed` çalıştırılabilir. Bu komut demo hesapları da açar (`admin@koskmanav.com` / `Kosk1234!` vb.). Seed sonrasında **demo yöneticinin şifresini hemen değiştirin veya hesabı silin**, demo kurye ve müşteri hesaplarını silin. Seed, Site Ayarları'nı **ezmez**.

## 7. Alan adı

1. Alan adını satın alın (örn. `koskmanav.com`, `.com.tr` için belge gerekebilir).
2. Vercel > **Settings > Domains** > `koskmanav.com` ve `www.koskmanav.com` ekleyin. Birini ana adres yapıp diğerini ona yönlendirin. Önerilen yönlendirme `www` → apex.
3. Vercel'in gösterdiği DNS kayıtlarını (A ve CNAME) alan adı firmasının paneline girin. Alternatif olarak nameserver'ları Vercel'e yönlendirin. SSL sertifikası otomatik gelir.
4. **`NEXT_PUBLIC_SERVER_URL=https://koskmanav.com`** olarak güncelleyin ve **Redeploy** yapın. Bu adım atlanırsa:
   - E-postalardaki takip ve panel linkleri eski adrese gider.
   - CSRF listesinde yalnızca bu adres bulunduğu için yeni alan adında cookie ile giriş (panel, müşteri, kurye) sorun çıkarabilir.
5. Clarity, GA4 ve Meta tarafında site adresini güncelleyin. Meta'da alan adı doğrulamasını yapın.
6. Mobil uygulamanın `EXPO_PUBLIC_API_URL` değerini yeni alan adına çevirip yeni build alın.

## 8. Yayın sonrası kontrol listesi

- [ ] `/admin` girişi çalışıyor, demo şifreler değiştirildi
- [ ] Panelden görsel yüklendi ve sitede görünüyor (Blob)
- [ ] Test siparişi verildi: dükkân sahibine e-posta (ve Telegram) geldi, müşteri e-postası geldi
- [ ] Takip linki doğru alan adını açıyor, harita mağaza konumunu gösteriyor
- [ ] Kurye hesabıyla `/kurye` sayfasından "Yolda" yapıldı, konum haritada göründü, "Teslim Edildi" yapıldı
- [ ] Mahalle listesi gerçek bölgeyle uyumlu, "Sipariş alımı açık" işaretli
- [ ] Hukuki sayfalar (mesafeli satış, gizlilik, iade) gerçek metinlerle güncellendi
- [ ] Clarity, GA4 ve Pixel olayları geliyor, çerez onayı çalışıyor
- [ ] Test siparişleri panelden silindi

## Sorun giderme

| Belirti | Olası neden |
|---|---|
| Build `payload migrate` adımında bekliyor veya hata veriyor | Veritabanı daha önce push ile değişmiş, ya da `PAYLOAD_DB_PUSH=true`. Temiz bir branch kullanın. |
| `relation "..." does not exist` | Migration üretilmemiş veya commit'lenmemiş (`web/src/migrations/`) |
| Görsel yükleme hatası | `BLOB_READ_WRITE_TOKEN` eksik |
| Panelde giriş sonrası tekrar giriş ekranı | `NEXT_PUBLIC_SERVER_URL` gerçek adresle uyuşmuyor (CSRF). Redeploy gerekebilir. |
| E-posta gelmiyor | SMTP değişkenleri yanlış, uygulama şifresi hatalı, ya da e-posta spam klasöründe. Vercel > Logs ekranında `[notify]` satırlarına bakın. |
