'use client'

import { ActionIcon, Anchor, Text } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconHeart, IconHeartFilled } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'

/** Favori kalp butonu. "card": fotoğrafın sağ üstünde küçük beyaz daire, "detail": miktar kontrolünün yanında. */
export function FavoriteButton({ productId, name, variant = 'card' }: { productId: number; name?: string; variant?: 'card' | 'detail' }) {
  const { favorites, toggleFavorite, loading } = useAuth()
  const pathname = usePathname()
  const [busy, setBusy] = useState(false)
  const active = favorites.has(productId)

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || loading) return
    setBusy(true)
    const res = await toggleFavorite(productId)
    setBusy(false)
    if (res.error === 'auth') {
      notifications.show({
        color: 'forest',
        title: 'Favoriler için giriş yap',
        message: (
          <Text fz="sm">
            Beğendiklerini kaydetmek için{' '}
            <Anchor component={Link} href={`/giris?next=${encodeURIComponent(pathname || '/')}`} fw={700} c="forest.7" fz="sm">
              giriş yap
            </Anchor>{' '}
            ya da üye ol.
          </Text>
        ),
      })
    } else if (res.error) {
      notifications.show({ color: 'red', message: res.error })
    } else if (res.added) {
      notifications.show({ color: 'forest', message: 'Favorilere eklendi', autoClose: 1200 })
    }
  }

  const label = active ? `${name ?? 'Ürünü'} favorilerden çıkar` : `${name ?? 'Ürünü'} favorilere ekle`
  const Icon = active ? IconHeartFilled : IconHeart

  if (variant === 'detail') {
    return (
      <ActionIcon size={50} radius="xl" variant="light" color={active ? 'red' : 'forest'} onClick={onClick} aria-label={label} aria-pressed={active}>
        <Icon size={24} />
      </ActionIcon>
    )
  }
  return (
    <ActionIcon
      size={32}
      radius="xl"
      variant="white"
      color={active ? 'red' : 'gray'}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      style={{ position: 'absolute', top: 8, left: 8, boxShadow: '0 2px 8px rgba(0,0,0,.08)', zIndex: 2 }}
    >
      <Icon size={17} />
    </ActionIcon>
  )
}
