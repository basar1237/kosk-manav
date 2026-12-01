# Denetim raporu şablonu

Dosya adı: `docs/raporlar/<YYYY-MM-DD>-denetim.md`

Her "yapıldı" ifadesinin yanında hangi kontrolün geçtiği yazılır. Test edilmemiş iş "tamamlandı" diye raporlanmaz.

## 1. Site sağlık durumu

- Denetim tarihi ve taranan adres:
- `pnpm qa` sonucu (typecheck, lint, test):
- `pnpm audit:site` sonucu (kritik hata, uyarı, taranan sayfa):
- E2E sonucu (çalıştırıldıysa):

## 2. Tasarım ve kullanıcı deneyimi

- Bulgular (kritik, yüksek, orta, düşük):
- Mobil deneyim notları:

## 3. Ürün kataloğu

- Ürün sayısı, görseli olmayan, açıklaması eksik, fiyatı geçersiz ürünler:
- Kategori durumu:

## 4. Osmaniye piyasa araştırması

- Araştırma tarihi ve kaynaklar:
- Doğrulanmış ve doğrulanmamış fiyat sayısı:
- Onay kuyruğuna eklenen öneriler:

## 5. Sipariş ve kurye operasyonları

- Durum dağılımı (pending, confirmed, preparing, on_the_way, delivered, cancelled):
- Bekleyen ve geciken sipariş sayısı:
- Ortalama teslim süresi:
- Stok uyarıları:

## 6. Teknik sorunlar

- Açık hatalar ve güvenlik notları:
- Bağımlılık açıkları (`pnpm audit`):

## 7. Yapılan değişiklikler

- Dal adı:
- Değişiklik listesi ve her biri için test sonucu:
- Geri alınan değişiklikler:

## 8. Bekleyen yönetici onayları

- `docs/ops/onay-kuyrugu.md` içindeki bekleyen girişler:

## 9. Bir sonraki denetimde yapılacak işler

- Öncelik sırasına göre liste:
