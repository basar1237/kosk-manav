// Müşteri oturumu. Kurye oturumu ayrı store'dadır (store/courier.ts) — asla karıştırılmaz.
import { create } from 'zustand';

import { customerLogin, customerMe, customerRegister, updateCustomer } from '@/api/auth';
import { ApiError } from '@/api/client';
import type { Address, Customer, ID } from '@/api/types';
import { secureStorage } from '@/utils/secureStorage';

const TOKEN_KEY = 'km.customer.token';

type AuthState = {
  token: string | null;
  user: Customer | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; phone: string; marketingConsent?: boolean }) => Promise<void>;
  refresh: () => Promise<void>;
  saveAddresses: (addresses: Address[]) => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  /** Favoriye ekler/çıkarır. Giriş yoksa 'auth' döner, aksi halde eklendiyse true. */
  toggleFavorite: (productId: ID) => Promise<'auth' | boolean>;
};

// Favori id'leri (populate edilmiş ya da düz id) → string listesi
export const favoriteIdsOf = (user: Customer | null) =>
  (user?.favorites ?? []).map((f) => String(typeof f === 'object' && f ? f.id : f));

export const useAuth = create<AuthState>()((set, get) => ({
  token: null,
  user: null,
  hydrated: false,
  hydrate: async () => {
    try {
      const token = await secureStorage.get(TOKEN_KEY);
      if (token) {
        set({ token });
        const user = await customerMe(token).catch((e) => {
          // Sadece token geçersizse oturumu kapat; ağ hatasında token'ı koru
          if (e instanceof ApiError && e.status === 401) return null;
          throw e;
        });
        if (user) set({ user });
        else {
          await secureStorage.remove(TOKEN_KEY);
          set({ token: null, user: null });
        }
      }
    } catch {
      // çevrimdışı: token kalsın, kullanıcı bilgisi sonra yüklenir
    } finally {
      set({ hydrated: true });
    }
  },
  login: async (email, password) => {
    const res = await customerLogin(email, password);
    await secureStorage.set(TOKEN_KEY, res.token);
    set({ token: res.token, user: res.user });
  },
  register: async (input) => {
    await customerRegister(input);
    await get().login(input.email, input.password);
  },
  refresh: async () => {
    const { token } = get();
    if (!token) return;
    const user = await customerMe(token);
    if (user) set({ user });
  },
  saveAddresses: async (addresses) => {
    const { token, user } = get();
    if (!token || !user) throw new Error('Giriş yapmalısınız');
    // Payload dizi güncellemesinde id'leri koruyoruz, yeni satırlarda id gönderilmez
    const clean = addresses.map(({ id, ...rest }) => (id ? { id, ...rest } : rest));
    const doc = await updateCustomer(token, user.id, { addresses: clean as Address[] });
    set({ user: { ...user, ...doc } });
  },
  updateProfile: async (data) => {
    const { token, user } = get();
    if (!token || !user) throw new Error('Giriş yapmalısınız');
    const doc = await updateCustomer(token, user.id, data);
    set({ user: { ...user, ...doc } });
  },
  logout: async () => {
    await secureStorage.remove(TOKEN_KEY);
    set({ token: null, user: null });
  },
  toggleFavorite: async (productId) => {
    const { token, user } = get();
    if (!token || !user) return 'auth';
    const current = favoriteIdsOf(user);
    const added = !current.includes(String(productId));
    const next = added ? [...current, String(productId)] : current.filter((id) => id !== String(productId));
    // İyimser güncelleme; hata olursa geri al
    set({ user: { ...user, favorites: next } });
    try {
      const doc = await updateCustomer(token, user.id, { favorites: next.map((id) => (/^\d+$/.test(id) ? Number(id) : id)) });
      set({ user: { ...get().user!, ...doc } });
      return added;
    } catch (e) {
      set({ user: { ...get().user!, favorites: user.favorites } });
      throw e;
    }
  },
}));
