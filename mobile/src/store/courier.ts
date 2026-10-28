// Kurye oturumu + konum paylaşımı. Müşteri hesabından tamamen bağımsızdır.
import * as Location from 'expo-location';
import { create } from 'zustand';

import { courierLogin, courierMe, sendCourierLocation } from '@/api/auth';
import { ApiError } from '@/api/client';
import type { Courier } from '@/api/types';
import { secureStorage } from '@/utils/secureStorage';

const TOKEN_KEY = 'km.courier.token';
const SEND_INTERVAL_MS = 10_000;

type Coords = { lat: number; lng: number; heading: number | null };

type CourierState = {
  token: string | null;
  user: Courier | null;
  hydrated: boolean;
  online: boolean;
  lastSentAt: number | null;
  lastCoords: Coords | null;
  locationError: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  goOnline: () => Promise<void>;
  goOffline: () => Promise<void>;
};

// Aktif izleyici ve zamanlayıcı modül seviyesinde tutulur (ekran değişse de çalışır)
let watcher: Location.LocationSubscription | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

function stopTracking() {
  watcher?.remove();
  watcher = null;
  if (timer) clearInterval(timer);
  timer = null;
}

export const useCourier = create<CourierState>()((set, get) => {
  const push = async () => {
    const { token, lastCoords, online } = get();
    if (!token || !online) return;
    try {
      await sendCourierLocation(token, { ...(lastCoords ?? {}), online: true });
      set({ lastSentAt: Date.now(), locationError: null });
    } catch (e) {
      set({ locationError: e instanceof Error ? e.message : 'Konum gönderilemedi' });
    }
  };

  return {
    token: null,
    user: null,
    hydrated: false,
    online: false,
    lastSentAt: null,
    lastCoords: null,
    locationError: null,
    hydrate: async () => {
      try {
        const token = await secureStorage.get(TOKEN_KEY);
        if (token) {
          set({ token });
          const user = await courierMe(token).catch((e) => {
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
        // çevrimdışı
      } finally {
        set({ hydrated: true });
      }
    },
    login: async (email, password) => {
      const res = await courierLogin(email, password);
      await secureStorage.set(TOKEN_KEY, res.token);
      set({ token: res.token, user: res.user });
    },
    logout: async () => {
      await get().goOffline();
      await secureStorage.remove(TOKEN_KEY);
      set({ token: null, user: null, lastCoords: null, lastSentAt: null });
    },
    goOnline: async () => {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        set({ locationError: 'Konum izni verilmedi. Ayarlardan izin verip tekrar deneyin.' });
        return;
      }
      stopTracking();
      set({ online: true, locationError: null });
      try {
        const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        set({ lastCoords: { lat: current.coords.latitude, lng: current.coords.longitude, heading: current.coords.heading ?? null } });
      } catch {
        // ilk konum alınamazsa izleyici dolduracak
      }
      watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
        (loc) => set({ lastCoords: { lat: loc.coords.latitude, lng: loc.coords.longitude, heading: loc.coords.heading ?? null } }),
      );
      await push();
      timer = setInterval(push, SEND_INTERVAL_MS);
    },
    goOffline: async () => {
      stopTracking();
      const { token, online } = get();
      set({ online: false });
      if (token && online) {
        await sendCourierLocation(token, { online: false }).catch(() => undefined);
      }
    },
  };
});
