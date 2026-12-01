'use client'

import { create } from 'zustand'

// Sepet çekmecesinin (sağdan açılan mini sepet) açık/kapalı durumu — header, alt menü ve
// mobil sepet çubuğu aynı çekmeceyi açar
type CartUiState = { opened: boolean; open: () => void; close: () => void }

export const useCartUi = create<CartUiState>()((set) => ({
  opened: false,
  open: () => set({ opened: true }),
  close: () => set({ opened: false }),
}))
