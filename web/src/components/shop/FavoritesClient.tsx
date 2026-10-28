'use client'

import { Alert, Button, Center, Loader, Stack, Text } from '@mantine/core'
import { IconHeart } from '@tabler/icons-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import type { ProductCardData } from '@/lib/data'
import { fetchProductCards } from '@/lib/productCards'

import { ProductGrid } from './ProductGrid'

export function FavoritesClient() {
  const { customer, loading, favorites } = useAuth()
  const router = useRouter()
  const [cards, setCards] = useState<ProductCardData[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!loading && !customer) router.replace('/giris?next=/favorilerim')
  }, [loading, customer, router])

  // Sunucudaki favori listesi değişince ürünleri yeniden çek (en son eklenen başta)
  const serverIds = useMemo(
    () =>
      (customer?.favorites ?? [])
        .map((f) => (typeof f === 'object' && f ? f.id : f))
        .filter((id): id is number => typeof id === 'number')
        .reverse(),
    [customer],
  )
  const key = serverIds.join(',')

  const customerId = customer?.id
  useEffect(() => {
    if (!customerId) return
    let alive = true
    const ids = key ? key.split(',').map(Number) : []
    fetchProductCards(ids)
      .then((c) => alive && setCards(c))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [key, customerId])

  if (loading || !customer || (cards === null && !error)) {
    return (
      <Center py={80}>
        <Loader color="forest" />
      </Center>
    )
  }
  if (error) {
    return (
      <Alert color="red" radius="md">
        Favoriler yüklenemedi. Sayfayı yenileyip tekrar deneyin.
      </Alert>
    )
  }

  // Kalpten çıkarılan ürün anında listeden düşsün
  const visible = (cards ?? []).filter((c) => favorites.has(c.id))
  if (!visible.length) {
    return (
      <Stack align="center" gap="sm" py={60}>
        <IconHeart size={40} color="#269a45" />
        <Text c="dimmed">Henüz favori ürünün yok. Ürünlerdeki kalbe dokunarak ekleyebilirsin.</Text>
        <Button component={Link} href="/urunler" variant="light" color="forest">
          Ürünlere göz at
        </Button>
      </Stack>
    )
  }
  return <ProductGrid products={visible} />
}
