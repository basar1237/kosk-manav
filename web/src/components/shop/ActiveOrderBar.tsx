'use client'

import { IconChevronRight } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { isShellHidden } from '@/components/layout/BottomNav'
import { forgetLastOrder, readLastOrder } from '@/lib/lastOrder'
import { ORDER_STATUSES, type OrderStatus } from '@/shared/constants'

type Live = { code: string; status: OrderStatus; eta: string | null }

const ICON: Partial<Record<OrderStatus, string>> = { pending: '🧾', confirmed: '✅', preparing: '🧺', on_the_way: '🛵' }

/** Son siparişin canlı durumu: sitede gezinirken header altında ince bir şerit ("Siparişin yolda › Takip et") */
export function ActiveOrderBar() {
  const pathname = usePathname()
  const [live, setLive] = useState<Live | null>(null)
  const hidden = isShellHidden(pathname) || pathname.startsWith('/siparis-takip')

  useEffect(() => {
    if (hidden) return
    const last = readLastOrder()
    if (!last) return
    let alive = true
    const load = () =>
      fetch(`/api/orders/track/${encodeURIComponent(last.code)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!alive || !j) return
          if (j.status === 'delivered' || j.status === 'cancelled') {
            forgetLastOrder()
            setLive(null)
            return
          }
          const eta =
            j.deliveryType === 'scheduled' && j.slotLabel
              ? String(j.slotLabel).replace('-', '–')
              : new Date(new Date(j.createdAt).getTime() + (j.estimatedMinutes ?? 40) * 60000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          setLive({ code: last.code, status: j.status, eta })
        })
        .catch(() => {})
    void load()
    const t = setInterval(load, 60000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [hidden])

  if (hidden || !live) return null
  return (
    <Link href={`/siparis-takip/${live.code}`} className="km-live-order">
      <span className="km-live-dot" aria-hidden />
      <span aria-hidden>{ICON[live.status] ?? '🛵'}</span>
      <span>
        <b>Siparişin: {ORDER_STATUSES[live.status]}</b>
        {live.eta && <span className="km-live-eta"> · Tahmini {live.eta}</span>}
      </span>
      <span className="km-live-cta">
        Takip et <IconChevronRight size={14} />
      </span>
    </Link>
  )
}
