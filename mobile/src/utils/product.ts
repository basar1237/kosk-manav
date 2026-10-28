import { isInSeason } from '@shared/pricing';

import { idOf, mediaUrl } from '@/api/client';
import type { Category, Product } from '@/api/types';

export const productImage = (p: Product, size: 'thumbnail' | 'card' | 'original' = 'card') => {
  const first = p.images?.[0];
  return mediaUrl(typeof first === 'object' ? first : null, size);
};

export const categoryImage = (c: Category) => mediaUrl(typeof c.image === 'object' ? c.image : null, 'thumbnail');

export const hasDiscount = (p: Product) => Boolean(p.compareAtPrice && p.compareAtPrice > p.price);

export const discountPercent = (p: Product) =>
  hasDiscount(p) ? Math.round(((p.compareAtPrice! - p.price) / p.compareAtPrice!) * 100) : 0;

export const isSeasonalNow = (p: Product) => Boolean(p.isSeasonal && isInSeason(p.seasonMonths));

export const productCategoryId = (p: Product) => idOf(p.category);

// Kategori görseli yoksa o kategorideki ilk fotoğraflı ürünü kullan (yuvarlak foto karolar için)
export const categoryPhoto = (c: Category, products: Product[]) =>
  categoryImage(c) ??
  products
    .filter((p) => String(productCategoryId(p)) === String(c.id))
    .map((p) => productImage(p, 'thumbnail'))
    .find(Boolean) ??
  null;
