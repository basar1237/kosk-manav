'use client'

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * Sunucu render'ında ve hydration sırasında `false`, sonrasında `true`.
 * localStorage'dan gelen (ör. zustand persist sepeti) içerik SSR çıktısıyla çakışmasın diye kullanılır.
 * İstemci tarafı gezinmede ilk render'dan itibaren `true` döner (gereksiz boş kare yok).
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
