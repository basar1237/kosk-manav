import { api, where } from './client';
import type { Banner, Category, Paginated, Product, SiteSettings } from './types';

export const fetchProducts = () =>
  api<Paginated<Product>>('/api/products', { query: { depth: 1, limit: 500, sort: 'sortOrder' } }).then((r) => r.docs);

export const fetchCategories = () =>
  api<Paginated<Category>>('/api/categories', { query: { depth: 1, limit: 100, sort: 'sortOrder' } }).then((r) => r.docs);

// Uygulamaya özel bannerlar + ana sayfa slider'ı birlikte
export const fetchBanners = () =>
  api<Paginated<Banner>>('/api/banners', {
    query: { ...where({ placement: { in: 'app,hero,home_middle' } }), depth: 1, limit: 50, sort: 'sortOrder' },
  }).then((r) => r.docs);

export const fetchSettings = () => api<SiteSettings>('/api/globals/site-settings', { query: { depth: 0 } });

export const fetchProduct = (id: string | number) => api<Product>(`/api/products/${id}`, { query: { depth: 1 } });
