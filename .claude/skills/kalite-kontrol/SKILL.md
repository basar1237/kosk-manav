---
name: kalite-kontrol
description: Köşk Manav'da her değişikliğin kalite kapısından geçmesi, güvenlik kontrolü ve gerektiğinde geri alma için. Typecheck, lint, test, site denetimi, e2e, gizli anahtar kontrolü ve revert adımlarını içerir. Kod değişikliği sonrası doğrulama istendiğinde kullanılır.
---

# Kalite kontrol

## Kalite kapısı

Bir değişiklik şu sırayla kontrol edilir. Bir adım başarısızsa değişiklik "tamamlandı" sayılmaz.

1. `cd web && pnpm typecheck`
2. `pnpm lint`
3. `pnpm test`
4. Sunucu çalışıyorsa `pnpm audit:site`. Kritik sayfalarda durum kodu 200 ve başlık dolu olmalı.
5. Sipariş, sepet, ödeme ya da fiyat mantığına dokunulduysa `pnpm test:e2e` (sunucu çalışırken).

Her adımın sonucunu rapora yaz: geçti, kaldı ya da atlandı (neden).

## Güvenlik kontrolü

Kod ve commit'te gizli anahtar yok: `git grep -nE "PAYLOAD_SECRET=|SMTP_PASS=|TELEGRAM_BOT_TOKEN=|NETGSM_PASSWORD="` ile kontrol et. Gerçek değer bulunursa commit'e alma.

`.env` dosyaları git'e girmiyor (`.gitignore`). Okuma iznine bakılmadan `web/.env` içeriği rapora yazılmaz.

Admin ve kurye uçları için `web/src/access/` kurallarını gözden geçir. Yeni bir uç eklendiyse kimlik doğrulama ve yetki kontrolü olmalı.

Bağımlılık açıkları için `pnpm audit` çalıştır ve yüksek ya da kritik olanları rapora yaz. Otomatik güncelleme yapma; önerini raporla.

## Geri alma

Değişiklik bozulursa:

1. Hangi commit'in bozduğunu bul: `git log --oneline -5`.
2. Commit'i geri al: `git revert <commit>`. Geçmişi yeniden yazan `git reset --hard` ya da `git push --force` kullanma.
3. Veritabanına dokunulduysa `web/backups/` altındaki son yedeği kullan. Yedeği geri yüklemek için kullanıcı onayı al.
4. Testleri yeniden çalıştır ve sonucu raporla.

Dal silme ve yeniden yazma işlemlerini kullanıcıya bırak.

## Yedekleme

Denetim öncesi `cd web && pnpm db:backup` çalıştır. Yedek `web/backups/kosk-manav-<zaman>.db` olarak kaydedilir. Yedekler git'e girmez.
