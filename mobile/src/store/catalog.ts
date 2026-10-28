// Katalog önbelleği: ürün sayısı küçük olduğu için hepsi bir kez yüklenir, arama cihazda yapılır.
import { create } from 'zustand';

import { fetchBanners, fetchCategories, fetchProducts, fetchSettings } from '@/api/catalog';
import type { Banner, Category, Product, SiteSettings } from '@/api/types';

type CatalogState = {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  settings: SiteSettings | null;
  loading: boolean;
  error: string | null;
  loadedAt: number | null;
  load: (force?: boolean) => Promise<void>;
};

const STALE_MS = 5 * 60 * 1000;

export const useCatalog = create<CatalogState>()((set, get) => ({
  products: [],
  categories: [],
  banners: [],
  settings: null,
  loading: false,
  error: null,
  loadedAt: null,
  load: async (force = false) => {
    const { loading, loadedAt } = get();
    if (loading) return;
    if (!force && loadedAt && Date.now() - loadedAt < STALE_MS) return;
    set({ loading: true, error: null });
    try {
      const [products, categories, banners, settings] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
        fetchBanners().catch(() => [] as Banner[]),
        fetchSettings().catch(() => null),
      ]);
      const now = Date.now();
      // Tarih aralığı dışındaki bannerları gizle
      const liveBanners = banners.filter(
        (b) => (!b.startsAt || new Date(b.startsAt).getTime() <= now) && (!b.endsAt || new Date(b.endsAt).getTime() >= now),
      );
      set({ products, categories, banners: liveBanners, settings, loadedAt: now });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Ürünler yüklenemedi' });
    } finally {
      set({ loading: false });
    }
  },
}));
