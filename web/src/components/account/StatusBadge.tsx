import { Badge, type BadgeProps } from '@mantine/core'

import { ORDER_STATUSES, type OrderStatus } from '@/shared/constants'

export const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'yellow',
  confirmed: 'blue',
  preparing: 'orange',
  on_the_way: 'lime',
  delivered: 'forest',
  cancelled: 'red',
}

export function StatusBadge({ status, ...props }: { status: string } & BadgeProps) {
  const s = status as OrderStatus
  return (
    <Badge color={STATUS_COLORS[s] ?? 'gray'} variant="light" radius="xl" {...props}>
      {ORDER_STATUSES[s] ?? status}
    </Badge>
  )
}

// ?next= parametresi sadece site içi yollara izin verir (açık yönlendirme engeli)
export const safeNext = (next: string | string[] | undefined, fallback = '/hesabim') => {
  const v = Array.isArray(next) ? next[0] : next
  return v && v.startsWith('/') && !v.startsWith('//') ? v : fallback
}
