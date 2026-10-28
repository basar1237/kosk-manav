import { Group, SimpleGrid, Text, Title } from '@mantine/core'
import { IconChevronRight } from '@tabler/icons-react'

import { LinkButton } from '@/components/ui/links'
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
    <SimpleGrid cols={{ base: 2, xs: 3, md: 4, lg: 5 }} spacing={{ base: 12, sm: 20 }} verticalSpacing={{ base: 20, sm: 28 }}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </SimpleGrid>
  )
}

export function SectionHeader({ title, subtitle, href, cta = 'Tümü' }: { title: string; subtitle?: string; href?: string; cta?: string }) {
  return (
    <Group justify="space-between" align="flex-end" mb="md" wrap="nowrap">
      <div>
        <Title order={2} fz={{ base: 21, sm: 26 }} c="forest.8" fw={800}>
          {title}
        </Title>
        {subtitle && (
          <Text c="dimmed" fz="sm" mt={2}>
            {subtitle}
          </Text>
        )}
      </div>
      {href && (
        <LinkButton href={href} variant="light" color="forest" size="xs" rightSection={<IconChevronRight size={14} />} style={{ flexShrink: 0 }}>
          {cta}
        </LinkButton>
      )}
    </Group>
  )
}
