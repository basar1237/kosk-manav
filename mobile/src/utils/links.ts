// CMS bağlantılarını (web yolları) uygulama ekranlarına çevirir.
import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';

import type { Banner, Category, Product, SiteSettings } from '@/api/types';

export type ProductFilter = 'seasonal' | 'discount' | 'featured';

export function openSearch(params: { category?: string; filter?: ProductFilter; q?: string } = {}) {
  router.navigate({ pathname: '/search', params });
}

// Toplu alım / esnaf teklifi: WhatsApp, yoksa telefon
export async function openBulkOrder(settings: SiteSettings | null) {
  const text = encodeURIComponent('Merhaba, Köşk Manav uygulamasından toplu alım (esnaf) fiyat teklifi almak istiyorum.');
  const wa = settings?.whatsapp?.replace(/\D/g, '');
  if (wa) {
    const url = `https://wa.me/${wa}?text=${text}`;
    try {
      await Linking.openURL(url);
      return;
    } catch {
      // WhatsApp açılamazsa telefona düş
    }
  }
  const phone = settings?.phone?.replace(/[^\d+]/g, '');
  if (phone) return Linking.openURL(`tel:${phone}`);
  Alert.alert('Toplu Alım', 'Toplu alım teklifi için lütfen mağazamızı arayın.');
}

export function handleBannerLink(
  banner: Banner,
  ctx: { products: Product[]; categories: Category[]; settings: SiteSettings | null },
) {
  const link = (banner.link ?? '').trim();
  if (/^https?:\/\//i.test(link)) return Linking.openURL(link);
  if (/toplu/.test(link)) return openBulkOrder(ctx.settings);
  if (/mevsim/.test(link)) return openSearch({ filter: 'seasonal' });
  if (/kampanya|indirim|firsat/.test(link)) return openSearch({ filter: 'discount' });
  if (/cok-satan/.test(link)) return openSearch({ filter: 'featured' });
  const slug = link.split('/').filter(Boolean).pop();
  if (/\/(urun|urunler)\/[^/]+/.test(link) && slug) {
    const p = ctx.products.find((x) => x.slug === slug);
    if (p) return router.push({ pathname: '/product/[id]', params: { id: String(p.id) } });
  }
  if (/\/kategori(ler)?\/[^/]+/.test(link) && slug) {
    const c = ctx.categories.find((x) => x.slug === slug);
    if (c) return openSearch({ category: String(c.id) });
  }
  return openSearch();
}
