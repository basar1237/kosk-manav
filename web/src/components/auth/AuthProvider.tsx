'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import type { Customer } from '@/payload-types'

// Sadece MÜŞTERİ oturumu (customers koleksiyonu). Kurye girişi /kurye sayfasında ayrıdır.
type AuthCtx = {
  customer: Customer | null
  loading: boolean
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<{ error?: string }>
  register: (data: { name: string; email: string; password: string; phone: string; marketingConsent?: boolean }) => Promise<{ error?: string }>
  logout: () => Promise<void>
  /** Favori ürün id'leri */
  favorites: Set<number>
  /** Favoriye ekler/çıkarır. Giriş yoksa { error: 'auth' } döner. */
  toggleFavorite: (productId: number) => Promise<{ error?: 'auth' | string; added?: boolean }>
}

const idsOf = (list: Customer['favorites']) =>
  (list ?? []).map((f) => (typeof f === 'object' && f ? f.id : f)).filter((id): id is number => typeof id === 'number')

const Ctx = createContext<AuthCtx | null>(null)

const errorOf = async (res: Response, fallback: string) => {
  try {
    const j = await res.json()
    return j?.errors?.[0]?.data?.errors?.[0]?.message || j?.errors?.[0]?.message || fallback
  } catch {
    return fallback
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  // İyimser güncelleme için yerel kopya; sunucu yanıtıyla eşitlenir
  const [favIds, setFavIdsState] = useState<number[]>([])
  const favRef = useRef<number[]>([])
  const setFavIds = (ids: number[]) => {
    favRef.current = ids
    setFavIdsState(ids)
  }

  useEffect(() => {
    const ids = idsOf(customer?.favorites)
    favRef.current = ids
    setFavIdsState(ids)
  }, [customer])

  const favorites = useMemo(() => new Set(favIds), [favIds])

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/customers/me', { credentials: 'include' })
      const j = await res.json()
      setCustomer(j?.user ?? null)
    } catch {
      setCustomer(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login: AuthCtx['login'] = async (email, password) => {
    const res = await fetch('/api/customers/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) return { error: 'E-posta veya şifre hatalı' }
    const j = await res.json()
    setCustomer(j.user)
    return {}
  }

  const register: AuthCtx['register'] = async (data) => {
    const res = await fetch('/api/customers', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) return { error: await errorOf(res, 'Kayıt olunamadı. Bu e-posta zaten kayıtlı olabilir.') }
    return login(data.email, data.password)
  }

  const logout = async () => {
    await fetch('/api/customers/logout', { method: 'POST', credentials: 'include' })
    setCustomer(null)
  }

  const toggleFavorite: AuthCtx['toggleFavorite'] = async (productId) => {
    if (!customer) return { error: 'auth' }
    const prev = favRef.current
    const added = !prev.includes(productId)
    const next = added ? [...prev, productId] : prev.filter((id) => id !== productId)
    setFavIds(next)
    try {
      const res = await fetch(`/api/customers/${customer.id}?depth=0`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites: next }),
      })
      if (!res.ok) throw new Error(await errorOf(res, 'Favori kaydedilemedi'))
      await refresh()
      return { added }
    } catch (e) {
      setFavIds(prev)
      return { error: e instanceof Error ? e.message : 'Favori kaydedilemedi' }
    }
  }

  return (
    <Ctx.Provider value={{ customer, loading, refresh, login, register, logout, favorites, toggleFavorite }}>{children}</Ctx.Provider>
  )
}

export const useAuth = () => {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth AuthProvider içinde kullanılmalı')
  return v
}
