# 07 — Bildirimler (E-posta ve Telegram)

Kaynak: `web/src/lib/notify.ts`, `web/src/lib/orderEmail.ts`, `web/src/collections/Orders.ts` ve `Forms.ts` hook'ları.

## Kime, ne zaman?

| Olay | Yönetici (e-posta + Telegram) | Müşteri (e-posta) |
|---|---|---|
| Yeni sipariş | ✓ "🛒 YENİ SİPARİŞ KM...-.... — tutar (ödeme yöntemi)", ürün listesi, adres, "Panelde aç" butonu | ✓ "Siparişiniz alındı", takip butonu (e-posta girdiyse) |
| Durum değişikliği | Yalnızca **Teslim Edildi** ve **İptal Edildi** | ✓ her değişiklikte |
| İletişim formu | ✓ "📩 Yeni iletişim mesajı" | — |
| Toplu sipariş talebi | ✓ "🚚 Yeni TOPLU sipariş talebi" | — |
| Şifremi unuttum | — | ✓ (Payload'un hazır e-postası) |

**Yönetici alıcıları:** Panelde **Site Ayarları > Bildirim > Sipariş bildirimi gidecek e-postalar** listesi kullanılır (varsayılan `basaryldrm1237@gmail.com`). Liste boşsa veya okunamazsa `ORDER_NOTIFY_EMAIL` ortam değişkenine düşülür.

Bildirim gönderimi hata verirse sipariş **bozulmaz**, hata sunucu loguna yazılır.

E-postadaki takip linki `NEXT_PUBLIC_SERVER_URL` + `/siparis-takip/<kod>` biçimindedir. Canlıda bu değişkenin gerçek alan adı olduğundan emin olun.

## Gmail ile SMTP kurulumu (adım adım)

Gmail normal şifreyle SMTP'ye izin vermez. Bunun için bir **Uygulama Şifresi** gerekir.

1. Gönderici olacak Gmail hesabıyla https://myaccount.google.com adresine girin.
2. **Güvenlik** > **Google'da oturum açma** > **2 Adımlı Doğrulama**'yı açın. Bu adım zorunludur, kapalıyken uygulama şifresi seçeneği çıkmaz.
3. https://myaccount.google.com/apppasswords adresine gidin (veya Güvenlik sayfasında "Uygulama şifreleri" diye arayın).
4. Uygulama adı olarak örneğin `Kosk Manav Site` yazın ve **Oluştur**'a basın.
5. Çıkan **16 haneli şifreyi** kopyalayın (örn. `abcd efgh ijkl mnop`). Boşluksuz yazmanız önerilir. Bu şifre bir daha gösterilmez.
6. `web/.env` dosyasını (Vercel'de Environment Variables bölümünü) şöyle doldurun:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=gonderici.hesap@gmail.com
SMTP_PASS=abcdefghijklmnop
SMTP_FROM=gonderici.hesap@gmail.com
```

7. Sunucuyu yeniden başlatın (Vercel'de yeniden deploy edin) ve bir test siparişi verin.

Notlar:
- Port 465 kullanıldığında bağlantı SSL ile kurulur (`secure: true`). 587 kullanılırsa STARTTLS devreye girer. Gmail için 465 önerilir.
- Gönderen adı "Köşk Manav" olarak görünür. `SMTP_FROM`, Gmail'de **gönderen hesabın kendi adresi** olmalıdır. Başka bir adres yazılırsa Gmail onu kendi adresiyle değiştirir.
- Gmail'in günlük gönderim sınırı vardır (kişisel hesapta günde yaklaşık 500 alıcı). Sipariş hacmi büyüyünce kendi alan adınızla Google Workspace'e ya da bir işlem e-postası servisine (Resend, Brevo, Amazon SES) geçin. Kodda yalnızca `SMTP_*` değişkenleri değişir.
- Müşteri e-postalarının spam klasörüne düşmemesi için alan adı alındıktan sonra kendi alan adınızdan gönderim yapıp SPF ve DKIM kayıtlarını tanımlayın.
- Uygulama şifresi sızarsa myaccount.google.com/apppasswords sayfasından silip yenisini oluşturun.

**SMTP tanımlı değilse** e-postalar gönderilmez, içerikleri sunucu konsoluna yazılır. Bu davranış lokal geliştirme için yeterlidir.

## Telegram ile telefona anlık bildirim (ücretsiz, isteğe bağlı)

E-postayı hemen fark etmek zor olabilir. Telegram'a düşen mesaj telefonda anında bildirim olarak görünür.

1. Telegram'da **@BotFather** ile sohbet açın ve `/newbot` yazın.
2. Bota bir ad (örn. `Köşk Manav Sipariş`) ve `bot` ile biten bir kullanıcı adı (örn. `kosk_manav_siparis_bot`) verin.
3. BotFather bir **token** verir (örn. `7012345678:AAH...`). Bu değer `TELEGRAM_BOT_TOKEN` olur.
4. Kendi botunuzu Telegram'da bulun, **Başlat** (`/start`) deyin ve herhangi bir mesaj yazın.
5. Tarayıcıda şu adresi açın: `https://api.telegram.org/bot<TOKEN>/getUpdates`. Cevapta `"chat":{"id":123456789,...}` kısmındaki sayı `TELEGRAM_CHAT_ID` olur.
   - **Grup kullanmak isterseniz** (örn. sahip ve çalışanlar): Botu gruba ekleyin, grupta bir mesaj yazın ve `getUpdates` adresini yeniden açın. Grup kimliği eksi işaretiyle başlar (`-100...`).
6. Ortam değişkenlerini ekleyin:

```env
TELEGRAM_BOT_TOKEN=7012345678:AAH...
TELEGRAM_CHAT_ID=123456789
```

7. Yeniden başlatın veya deploy edin. Yeni sipariş, iletişim mesajı, toplu talep, teslim ve iptal olayları Telegram'a düşer.

Token'ı kimseyle paylaşmayın. Sızarsa BotFather'da `/revoke` komutuyla yenileyin.
