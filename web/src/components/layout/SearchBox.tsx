'use client'

import { Box, Group, Paper, Text, TextInput, UnstyledButton } from '@mantine/core'
import { useClickOutside, useDebouncedValue } from '@mantine/hooks'
import { IconArrowRight, IconSearch } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'

import { trackEvent } from '@/lib/track'
import { UNITS, type Unit } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'
import { searchProducts } from '@/shared/search'

export type SearchItem = { name: string; slug: string; price: number; unit: Unit; image: string | null; emoji: string | null; category: string }

// Yazarken açılan fotoğraflı öneri listesi ("kar" → Karpuz, Karnabahar)
export function SearchBox({ items, placeholder, size = 'md' }: { items: SearchItem[]; placeholder: string; size?: 'sm' | 'md' }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [debounced] = useDebouncedValue(q, 80)
  const ref = useClickOutside(() => setOpen(false))

  const results = useMemo(() => (debounced.trim() ? searchProducts(items, debounced, { limit: 8, extra: (i) => i.category }) : []), [items, debounced])

  const go = (href: string) => {
    setOpen(false)
    setActive(-1)
    router.push(href)
  }
  const submit = () => {
    if (active >= 0 && results[active]) return go(`/urun/${results[active].slug}`)
    if (q.trim()) trackEvent('search', { search_term: q.trim() })
    go(q.trim() ? `/urunler?q=${encodeURIComponent(q.trim())}` : '/urunler')
  }

  return (
    <Box ref={ref} pos="relative" style={{ width: '100%' }}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <TextInput
          value={q}
          onChange={(e) => {
            setQ(e.currentTarget.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, results.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, -1))
            } else if (e.key === 'Escape') setOpen(false)
          }}
          placeholder={placeholder}
          leftSection={<IconSearch size={18} />}
          radius="xl"
          size={size}
          aria-label="Ürün ara"
          autoComplete="off"
          styles={{ input: { background: '#f3f7f4', border: '1px solid transparent' } }}
        />
      </form>

      {open && q.trim() && (
        <Paper shadow="lg" radius="lg" p={6} withBorder pos="absolute" top="calc(100% + 6px)" left={0} right={0} style={{ zIndex: 400 }}>
          {results.length === 0 ? (
            <Text c="dimmed" fz="sm" p="sm">
              “{q}” için ürün bulunamadı
            </Text>
          ) : (
            results.map((r, i) => (
              <UnstyledButton
                key={r.slug}
                onClick={() => go(`/urun/${r.slug}`)}
                onMouseEnter={() => setActive(i)}
                w="100%"
                p={6}
                style={{ borderRadius: 12, background: i === active ? '#edfaf0' : undefined }}
              >
                <Group wrap="nowrap" gap="sm">
                  <Box w={44} h={44} style={{ borderRadius: 10, overflow: 'hidden', flexShrink: 0, background: '#edfaf0', display: 'grid', placeItems: 'center', fontSize: 24 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.image ? <img src={r.image} alt="" width={44} height={44} style={{ objectFit: 'cover' }} /> : r.emoji}
                  </Box>
                  <Box style={{ flex: 1, minWidth: 0 }}>
                    <Text fw={700} fz="sm" lineClamp={1}>
                      {r.name}
                    </Text>
                    <Text fz="xs" c="dimmed">
                      {r.category}
                    </Text>
                  </Box>
                  <Text fw={800} fz="sm" c="forest.8" style={{ whiteSpace: 'nowrap' }}>
                    {formatTL(r.price)} <Text span fz="xs" c="dimmed" fw={500}>/ {UNITS[r.unit].label}</Text>
                  </Text>
                </Group>
              </UnstyledButton>
            ))
          )}
          <UnstyledButton onClick={submit} w="100%" p="xs" mt={2} style={{ borderTop: '1px solid var(--km-border)' }}>
            <Group gap={6} justify="center" c="forest.7" fz="sm" fw={700}>
              “{q}” için tüm sonuçlar <IconArrowRight size={14} />
            </Group>
          </UnstyledButton>
        </Paper>
      )}
    </Box>
  )
}
