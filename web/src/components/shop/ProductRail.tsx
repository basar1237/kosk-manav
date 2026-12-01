'use client'

import { ActionIcon } from '@mantine/core'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { ProductCardData } from '@/lib/data'

import { ProductCard } from './ProductCard'

/** Yatay kaydırılan ürün rafı: mobilde parmakla, masaüstünde ok düğmeleriyle */
export function ProductRail({ products, priority = false }: { products: ProductCardData[]; priority?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }, [])

  useEffect(() => {
    update()
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [update])

  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' })

  if (!products.length) return null
  return (
    <div className="km-rail">
      {!edge.start && (
        <ActionIcon className="km-rail-btn" data-dir="prev" size={40} radius="xl" variant="white" color="dark" onClick={() => scroll(-1)} aria-label="Önceki ürünler">
          <IconChevronLeft size={20} />
        </ActionIcon>
      )}
      <div ref={ref} className="km-rail-track" onScroll={update}>
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} priority={priority && i < 3} />
        ))}
      </div>
      {!edge.end && (
        <ActionIcon className="km-rail-btn" data-dir="next" size={40} radius="xl" variant="white" color="dark" onClick={() => scroll(1)} aria-label="Sonraki ürünler">
          <IconChevronRight size={20} />
        </ActionIcon>
      )}
    </div>
  )
}
