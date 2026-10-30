import 'server-only'

import type { Payload } from 'payload'

import { ISSUE_TYPES, ORDER_STATUSES, PAYMENT_METHODS } from '@/shared/constants'
import { round2 } from '@/shared/pricing'
import { addDaysYmd, turkeyParts } from '@/shared/schedule'

// Rapor hesapları — tüm gün sınırları TÜRKİYE saatiyle (sabit UTC+3).
// Siparişler oluşturulma tarihine (createdAt) göre aralığa girer. Ciro: finalTotal ?? total, iptaller hariç.

export type RangeKey = 'bugun' | '7' | '30' | 'ozel'
export type GroupKey = 'gun' | 'hafta' | 'ay'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_RANGE_DAYS = 366
const collator = new Intl.Collator('tr', { sensitivity: 'base', numeric: true })

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const validYmd = (v: unknown): v is string => typeof v === 'string' && DATE_RE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

export const todayYmd = () => turkeyParts(new Date()).ymd

export type ReportRange = { key: RangeKey; from: string; to: string; days: number; group: GroupKey }

export function parseRange(sp: Record<string, string | string[] | undefined>): ReportRange {
  const today = todayYmd()
  const raw = one(sp.aralik)
  let key: RangeKey = raw === 'bugun' || raw === '7' || raw === '30' || raw === 'ozel' ? raw : '7'
  let from = today
  let to = today
  if (key === '7') from = addDaysYmd(today, -6)
  else if (key === '30') from = addDaysYmd(today, -29)
  else if (key === 'ozel') {
    const bas = one(sp.bas)
    const bit = one(sp.bit)
    if (validYmd(bas) && validYmd(bit)) {
      ;[from, to] = bas <= bit ? [bas, bit] : [bit, bas]
      // Çok uzun aralık sayfayı ağırlaştırmasın
      if (daysBetween(from, to) >= MAX_RANGE_DAYS) from = addDaysYmd(to, -(MAX_RANGE_DAYS - 1))
    } else {
      key = '7'
      from = addDaysYmd(today, -6)
    }
  }
  const days = daysBetween(from, to) + 1
  const g = one(sp.grup)
  const group: GroupKey = g === 'gun' || g === 'hafta' || g === 'ay' ? g : days <= 31 ? 'gun' : days <= 120 ? 'hafta' : 'ay'
  return { key, from, to, days, group }
}

// [from 00:00, to+1 00:00) — Türkiye saati
const isoRange = (from: string, to: string) => ({
  start: new Date(`${from}T00:00:00+03:00`).toISOString(),
  end: new Date(`${addDaysYmd(to, 1)}T00:00:00+03:00`).toISOString(),
})

type RepItem = {
  product?: number | { id: number } | null
  name: string
  unit: string
  quantity: number
  unitPrice?: number | null
  lineTotal?: number | null
  deliveredQty?: number | null
  removed?: boolean | null
}

type RepOrder = {
  id: number
  status: string
  total: number
  finalTotal?: number | null
  paymentMethod: string
  neighborhood?: string | null
  courier?: number | { id: number } | null
  rating?: number | null
  issueType?: string | null
  items?: RepItem[] | null
  createdAt: string
}

const grand = (o: Pick<RepOrder, 'total' | 'finalTotal'>) => (typeof o.finalTotal === 'number' ? o.finalTotal : Number(o.total) || 0)
const relId = (v: number | { id: number } | null | undefined) => (v == null ? null : typeof v === 'object' ? v.id : v)

async function findOrders(payload: Payload, from: string, to: string, full: boolean): Promise<RepOrder[]> {
  const { start, end } = isoRange(from, to)
  const { docs } = await payload.find({
    collection: 'orders',
    where: { and: [{ createdAt: { greater_than_equal: start } }, { createdAt: { less_than: end } }] },
    sort: 'createdAt',
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: full
      ? {
          status: true,
          total: true,
          finalTotal: true,
          paymentMethod: true,
          neighborhood: true,
          courier: true,
          rating: true,
          issueType: true,
          createdAt: true,
          items: { product: true, name: true, unit: true, quantity: true, unitPrice: true, lineTotal: true, deliveredQty: true, removed: true },
        }
      : { status: true, total: true, finalTotal: true, createdAt: true },
  })
  return docs as unknown as RepOrder[]
}

// ---- Gün / hafta / ay kovaları ----

const fmtShort = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fmtDayLong = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'UTC' })
const fmtMonth = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const utc = (ymd: string) => new Date(`${ymd}T00:00:00Z`)

// Hafta pazartesi başlar
const weekStart = (ymd: string) => addDaysYmd(ymd, -((utc(ymd).getUTCDay() + 6) % 7))

const bucketKey = (ymd: string, g: GroupKey) => (g === 'gun' ? ymd : g === 'hafta' ? weekStart(ymd) : ymd.slice(0, 7))

const bucketLabel = (key: string, g: GroupKey) => {
  if (g === 'gun') return fmtDayLong.format(utc(key))
  if (g === 'hafta') return `${fmtShort.format(utc(key))} – ${fmtShort.format(utc(addDaysYmd(key, 6)))}`
  return fmtMonth.format(utc(`${key}-01`))
}

// ---- Rapor ----

export type RevenueBucket = { key: string; label: string; orders: number; revenue: number }
export type ProductRow = { key: string; name: string; unit: string; qty: number; revenue: number; orderCount: number }
export type NamedRow = { name: string; orders: number; revenue: number }
export type CourierRow = { name: string; delivered: number; revenue: number; cash: number; ratingAvg: number | null; ratingCount: number }

export type Report = {
  range: ReportRange
  quick: { today: number; todayOrders: number; week: number; weekOrders: number; month: number; monthOrders: number }
  totals: {
    orders: number // iptal dahil tüm siparişler
    live: number // iptal hariç
    cancelled: number
    revenue: number
    deliveredRevenue: number
    avgBasket: number
  }
  statusCounts: { status: string; label: string; count: number }[]
  buckets: RevenueBucket[]
  payments: { method: string; label: string; orders: number; revenue: number }[]
  topByQty: ProductRow[]
  topByRevenue: ProductRow[]
  neighborhoods: NamedRow[]
  couriers: CourierRow[]
  rating: { avg: number | null; count: number; dist: { star: number; count: number }[] }
  issues: { type: string; label: string; count: number }[]
}

const TOP_N = 15

export async function getReport(payload: Payload, range: ReportRange): Promise<Report> {
  const today = todayYmd()
  const [orders, last30] = await Promise.all([
    findOrders(payload, range.from, range.to, true),
    findOrders(payload, addDaysYmd(today, -29), today, false),
  ])

  // Sabit hızlı kartlar: bugün / son 7 gün / son 30 gün (seçili aralıktan bağımsız)
  const quick = { today: 0, todayOrders: 0, week: 0, weekOrders: 0, month: 0, monthOrders: 0 }
  const weekFrom = addDaysYmd(today, -6)
  for (const o of last30) {
    if (o.status === 'cancelled') continue
    const d = turkeyParts(new Date(o.createdAt)).ymd
    const t = grand(o)
    quick.month += t
    quick.monthOrders++
    if (d >= weekFrom) {
      quick.week += t
      quick.weekOrders++
    }
    if (d === today) {
      quick.today += t
      quick.todayOrders++
    }
  }
  quick.today = round2(quick.today)
  quick.week = round2(quick.week)
  quick.month = round2(quick.month)

  const live = orders.filter((o) => o.status !== 'cancelled')

  // Durum dağılımı (bilinmeyen durumlar da gösterilir)
  const statusMap = new Map<string, number>(Object.keys(ORDER_STATUSES).map((s) => [s, 0]))
  for (const o of orders) statusMap.set(o.status, (statusMap.get(o.status) ?? 0) + 1)
  const statusCounts = [...statusMap].map(([status, count]) => ({
    status,
    label: (ORDER_STATUSES as Record<string, string>)[status] ?? status,
    count,
  }))

  // Ciro kovaları — aralıktaki boş günler/haftalar/aylar da 0 ile listelenir
  const buckets = new Map<string, RevenueBucket>()
  for (let d = range.from; d <= range.to; d = addDaysYmd(d, 1)) {
    const k = bucketKey(d, range.group)
    if (!buckets.has(k)) buckets.set(k, { key: k, label: bucketLabel(k, range.group), orders: 0, revenue: 0 })
  }

  const payMap = new Map<string, { orders: number; revenue: number }>()
  const prodMap = new Map<string, ProductRow & { orderIds: Set<number> }>()
  const hoodMap = new Map<string, NamedRow>()
  const courierMap = new Map<number | 'none', { delivered: number; revenue: number; cash: number; ratingSum: number; ratingCount: number }>()
  const dist = new Map<number, number>([5, 4, 3, 2, 1].map((s) => [s, 0]))
  const issueMap = new Map<string, number>()
  let revenue = 0
  let deliveredRevenue = 0
  let ratingSum = 0
  let ratingCount = 0

  for (const o of live) {
    const t = grand(o)
    revenue += t
    if (o.status === 'delivered') deliveredRevenue += t

    const b = buckets.get(bucketKey(turkeyParts(new Date(o.createdAt)).ymd, range.group))
    if (b) {
      b.orders++
      b.revenue += t
    }

    const p = payMap.get(o.paymentMethod) ?? { orders: 0, revenue: 0 }
    p.orders++
    p.revenue += t
    payMap.set(o.paymentMethod, p)

    const hoodName = (o.neighborhood ?? '').trim() || 'Belirtilmemiş'
    const hoodKey = hoodName.toLocaleLowerCase('tr')
    const h = hoodMap.get(hoodKey) ?? { name: hoodName, orders: 0, revenue: 0 }
    h.orders++
    h.revenue += t
    hoodMap.set(hoodKey, h)

    // Ürünler: kapıda çıkarılanlar hariç, teslim edilen miktar varsa o geçerli (kesin tutarla aynı hesap)
    for (const it of o.items ?? []) {
      if (it.removed) continue
      const qty = Number(it.deliveredQty ?? it.quantity) || 0
      const line = it.unitPrice != null ? round2(Number(it.unitPrice) * qty) : Number(it.lineTotal) || 0
      const pid = relId(it.product)
      const key = `${pid ?? `n:${it.name}`}|${it.unit}`
      const row = prodMap.get(key) ?? { key, name: it.name, unit: it.unit, qty: 0, revenue: 0, orderCount: 0, orderIds: new Set<number>() }
      row.qty += qty
      row.revenue += line
      row.orderIds.add(o.id)
      prodMap.set(key, row)
    }

    if (o.status === 'delivered') {
      const cid = relId(o.courier) ?? 'none'
      const c = courierMap.get(cid) ?? { delivered: 0, revenue: 0, cash: 0, ratingSum: 0, ratingCount: 0 }
      c.delivered++
      c.revenue += t
      if (o.paymentMethod === 'cash') c.cash += t
      if (typeof o.rating === 'number') {
        c.ratingSum += o.rating
        c.ratingCount++
      }
      courierMap.set(cid, c)
    }

    if (typeof o.rating === 'number' && o.rating >= 1 && o.rating <= 5) {
      ratingSum += o.rating
      ratingCount++
      const star = Math.round(o.rating)
      dist.set(star, (dist.get(star) ?? 0) + 1)
    }
    if (o.issueType) issueMap.set(o.issueType, (issueMap.get(o.issueType) ?? 0) + 1)
  }

  // Kurye adları
  const courierIds = [...courierMap.keys()].filter((k): k is number => k !== 'none')
  const courierDocs = courierIds.length
    ? (
        await payload.find({
          collection: 'couriers',
          where: { id: { in: courierIds } },
          pagination: false,
          depth: 0,
          overrideAccess: true,
          select: { name: true },
        })
      ).docs
    : []
  const courierName = (id: number | 'none') =>
    id === 'none' ? 'Atanmamış' : (courierDocs.find((c) => c.id === id)?.name ?? `Kurye #${id}`)

  const products = [...prodMap.values()].map(({ orderIds, ...r }) => ({
    ...r,
    qty: round2(r.qty),
    revenue: round2(r.revenue),
    orderCount: orderIds.size,
  }))

  return {
    range,
    quick,
    totals: {
      orders: orders.length,
      live: live.length,
      cancelled: orders.length - live.length,
      revenue: round2(revenue),
      deliveredRevenue: round2(deliveredRevenue),
      avgBasket: live.length ? round2(revenue / live.length) : 0,
    },
    statusCounts,
    buckets: [...buckets.values()].map((b) => ({ ...b, revenue: round2(b.revenue) })),
    payments: Object.entries(PAYMENT_METHODS).map(([method, label]) => {
      const p = payMap.get(method) ?? { orders: 0, revenue: 0 }
      return { method, label, orders: p.orders, revenue: round2(p.revenue) }
    }),
    // Miktar sıralaması birim bazındadır (kg ile adet ayrı satırdır)
    topByQty: [...products].sort((a, b) => b.qty - a.qty || collator.compare(a.name, b.name)).slice(0, TOP_N),
    topByRevenue: [...products].sort((a, b) => b.revenue - a.revenue || collator.compare(a.name, b.name)).slice(0, TOP_N),
    neighborhoods: [...hoodMap.values()]
      .map((h) => ({ ...h, revenue: round2(h.revenue) }))
      .sort((a, b) => b.orders - a.orders || b.revenue - a.revenue || collator.compare(a.name, b.name)),
    couriers: [...courierMap]
      .map(([id, c]) => ({
        name: courierName(id),
        delivered: c.delivered,
        revenue: round2(c.revenue),
        cash: round2(c.cash),
        ratingAvg: c.ratingCount ? Math.round((c.ratingSum / c.ratingCount) * 10) / 10 : null,
        ratingCount: c.ratingCount,
      }))
      .sort((a, b) => b.delivered - a.delivered || collator.compare(a.name, b.name)),
    rating: {
      avg: ratingCount ? Math.round((ratingSum / ratingCount) * 10) / 10 : null,
      count: ratingCount,
      dist: [...dist].map(([star, count]) => ({ star, count })),
    },
    issues: [...issueMap]
      .map(([type, count]) => ({ type, label: (ISSUE_TYPES as Record<string, string>)[type] ?? type, count }))
      .sort((a, b) => b.count - a.count),
  }
}
