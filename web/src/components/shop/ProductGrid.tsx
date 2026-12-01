import { SimpleGrid, Text } from '@mantine/core'
import { IconChevronRight } from '@tabler/icons-react'
import Link from 'next/link'

import type { ProductCardData } from '@/lib/data'

import { ProductCard } from './ProductCard'

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  if (!products.length) {
    return (
      <Text c="dimmed" ta="center" py="xl">
        Bu bölümde şu an ürün yok.
      </Text>
    )
  }
  return (
    <SimpleGrid cols={{ base: 2, xs: 3, sm: 4, md: 5, lg: 6 }} spacing={{ base: 10, sm: 14 }} verticalSpacing={{ base: 10, sm: 14 }}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </SimpleGrid>
  )
}

/** Bölüm başlığı: solda başlık (+ alt yazı), sağda "Tümü ›" bağlantısı */
export function SectionHeader({ title, subtitle, href, cta = 'Tümü' }: { title: string; subtitle?: string; href?: string; cta?: string }) {
  return (
    <div className="km-shead">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="km-shead-link">
          {cta}
          <IconChevronRight size={16} stroke={2.4} />
        </Link>
      )}
    </div>
  )
}
