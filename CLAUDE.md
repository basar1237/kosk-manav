# Köşk Manav: proje hafızası

Osmaniye Merkez'in sanal manavı. Web sitesi (`web/`), mobil uygulama (`mobile/`, yapım aşamasında) ve ortak backend (`web/` içindeki Payload CMS + Next.js API) tek repoda.

Ayrıntılı dokümantasyon `docs/` klasöründe. Başlıcaları: mimari (02), API (05), sipariş akışı (06), analitik ve reklam (08), yol haritası (11).

## Teknoloji özeti

- Web: Next.js 16 (App Router), React 19, TypeScript, Mantine 8, Payload CMS 3.92.
- Veritabanı: lokalde SQLite (`web/kosk-manav.db`), Vercel'de Postgres (Neon).
- Testler: Vitest (birim, `web/src/**/*.test.ts`), Playwright (duman testi, `web/e2e/`).
- Paket yöneticisi: pnpm 9+. Node 22+.

## Önce okunacaklar

- `web/AGENTS.md`: Next.js 16 kırıcı değişiklikler içerir. Kod yazmadan önce `web/node_modules/next/dist/docs/` içindeki ilgili rehbere bak.
- `docs/06-siparis-teslimat-akisi.md`: sipariş durumları ve kurye akışı.
- `web/src/shared/`: fiyat, kupon ve program kuralları. Web ve mobil bu kodu ortak kullanır.

## Değiştirilmez kurallar

1. Canlı veritabanına hiçbir komut bağlanma. Sadece lokal SQLite üzerinde çalış. `DATABASE_URL` `postgres` ile başlıyorsa işlem yapma.
2. Gerçek ürün fiyatı, stok, sipariş, ödeme, iade ve müşteri verisi onaysız değiştirilmez. Fiyat önerisi `docs/ops/onay-kuyrugu.md` dosyasına yazılır ve yönetici onayı beklenir.
3. Kurye konumu yalnızca yetkili uçtan (`/api/courier/location`) okunur. Konum verisi raporlara, loglara ve commit'lere yazılmaz.
4. Müşteri kişisel verisi (ad, telefon, adres, e-posta) raporlara ve commit'lere yazılmaz. Gerekirse sayısal özet kullan.
5. Görseller yalnızca lisanslı kaynaklardan (Pexels lisansı veya kendi çekimi) eklenir. Kaynak kaydı `web/seed-images/credits.json` içinde tutulur.
6. Commit ve push yalnızca kullanıcı açıkça istediğinde yapılır. Ana dal (`main`) üzerinde doğrudan çalışılmaz; `isletme/<konu>` dalı kullanılır.
7. Hiçbir değişiklik testler geçmeden "tamamlandı" sayılmaz. Bkz. `kalite-kontrol` skill'i.
8. Bir değişiklik bozulursa geri al. Geri alma adımları için `kalite-kontrol` skill'ine bak.

## Komutlar

```bash
cd web
pnpm install
cp .env.example .env          # PAYLOAD_SECRET değerini değiştir
pnpm seed                     # örnek veri (yalnızca lokal)
pnpm dev                      # http://localhost:3000

pnpm typecheck                # tip kontrolü
pnpm lint                     # ESLint
pnpm test                     # Vitest birim testleri
pnpm qa                       # typecheck + lint + test birlikte
pnpm test:e2e                 # Playwright (sunucu çalışırken)
pnpm audit:site               # tüm sitemap sayfalarını tara, reports/ altına rapor yaz (sunucu çalışırken)
pnpm db:backup                # lokal SQLite yedeği al (backups/ altına)
```

## Agent ekibi

Ana oturum "İşletme Müdürü" rolünü üstlenir (`.claude/agents/isletme-muduru.md`). Uzmanlar `.claude/agents/` altında tanımlı:

- `ui-ux-tasarimci`: mobil öncelikli tasarım denetimi ve iyileştirme.
- `piyasa-analisti`: Osmaniye sebze ve meyve fiyat araştırması. Yalnızca kaynaklı ve tarihli veri.
- `urun-katalog-yoneticisi`: ürün kartları, görseller, açıklamalar, kategoriler.
- `teslimat-operasyon-yoneticisi`: sipariş akışı, geciken siparişler, kurye atama, teslimat süreleri.
- `yazilim-qa-muhendisi`: kod kalitesi, güvenlik, performans, testler.
- `buyume-yoneticisi`: dönüşüm, müşteri memnuniyeti, SEO ve satış önerileri.

Not: Claude Code'da alt agent başka agent çağıramaz. Koordinasyon ana oturumda yapılır: işletme müdürü görevi uzmana verir, uzmanın raporunu alır ve birleştirir.

Her denetim raporu `docs/raporlar/` altına yazılır. Şablon: `docs/ops/denetim-raporu-sablonu.md`.

## Denetim döngüsü

Her denetimde sırasıyla: siteyi incele (`pnpm audit:site`), sorunları önem derecesine göre sırala, uzmanlara görev dağıt, çözüm öner, güvenli ve düşük riskli iyileştirmeleri uygula, testleri çalıştır, hatalı değişiklikleri geri al, sonucu raporla. Ayrıntı için `manav-isletme-yonetimi` skill'ine bak.
