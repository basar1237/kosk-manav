'use client'

import { Chip, Group, Select, Text, TextInput } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useMemo, useState } from 'react'

import type { ProductCardData } from '@/lib/data'
import { searchProducts } from '@/shared/search'

import { ProductCard } from './ProductCard'

// İstemci tarafı filtre + sıralama (ürün sayısı küçük olduğu için yeterli ve hızlı)
export function ProductBrowser({ products, initialQuery = '', showCategoryFilter = true }: { products: ProductCardData[]; initialQuery?: string; showCategoryFilter?: boolean }) {
  const [q, setQ] = useState(initialQuery)
  const [cat, setCat] = useState<string>('all')
  const [sort, setSort] = useState<string>('default')

  const categories = useMemo(() => [...new Set(products.map((p) => p.categoryName).filter(Boolean))] as string[], [products])

  const filtered = useMemo(() => {
    // Türkçe karakter + yazım hatası toleranslı arama; sorgu varsa alakaya göre sıralı
    const base = q.trim() ? searchProducts(products, q, { limit: 500, extra: (p) => p.categoryName ?? '' }) : products
    let list = base.filter((p) => cat === 'all' || p.categoryName === cat)
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'discount') list = [...list].sort((a, b) => Number(Boolean(b.compareAtPrice)) - Number(Boolean(a.compareAtPrice)))
    return list
  }, [products, q, cat, sort])

  return (
    <>
      <Group justify="space-between" mb="md" gap="sm">
        <TextInput value={q} onChange={(e) => setQ(e.currentTarget.value)} placeholder="Bu listede ara..." leftSection={<IconSearch size={16} />} radius="xl" w={{ base: '100%', sm: 320 }} />
        <Select
          value={sort}
          onChange={(v) => setSort(v ?? 'default')}
          data={[
            { value: 'default', label: 'Önerilen' },
            { value: 'price-asc', label: 'Fiyat: düşükten yükseğe' },
            { value: 'price-desc', label: 'Fiyat: yüksekten düşüğe' },
            { value: 'discount', label: 'İndirimliler önce' },
          ]}
          w={{ base: '100%', sm: 240 }}
          allowDeselect={false}
        />
      </Group>
      {showCategoryFilter && categories.length > 1 && (
        <div className="km-chip-scroll" style={{ marginBottom: 16 }}>
          <Chip.Group value={cat} onChange={(v) => setCat(v as string)}>
            <Chip value="all" color="forest" variant="filled">
              Tümü
            </Chip>
            {categories.map((c) => (
              <Chip key={c} value={c} color="forest" variant="filled" style={{ flexShrink: 0 }}>
                {c}
              </Chip>
            ))}
          </Chip.Group>
        </div>
      )}
      <Text fz="sm" c="dimmed" mb="sm">
        {filtered.length} ürün
      </Text>
      {filtered.length ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(170px, 45%), 1fr))', gap: 14 }}>
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <Text ta="center" py={60} c="dimmed" fz="lg">
          🥲 Aradığın ürünü bulamadık. Başka bir kelime dene.
        </Text>
      )}
    </>
  )
}
