// Toplama listesi (günlük sipariş toplamı) — endpoint ve /yonetim sayfaları ORTAK kullanır.
// Not: payload.config üzerinden de yüklendiği için 'server-only' / next/* import ETMEZ.
import type { Payload, Where } from 'payload'

import type { Order } from '../payload-types'
import { ORDER_STATUSES, type OrderStatus } from '../shared/constants'
import { round2 } from '../shared/pricing'

export const DEFAULT_PICKING_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing']
export const ALL_STATUSES = Object.keys(ORDER_STATUSES) as OrderStatus[]

const TZ = 'Europe/Istanbul'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const collator = new Intl.Collator('tr', { sensitivity: 'base', numeric: true })

export type PickingProduct = { productId: number | null; name: string; unit: string; totalQty: number; orderCount: number }

export type PickingOrder = {
  id: number
  orderNumber: string
  customerName: string
  neighborhood: string
  total: number
  paymentMethod: Order['paymentMethod']
  deliveryVehicle: Order['deliveryVehicle']
  status: Order['status']
  courierName: string | null
  createdAt: string
}

export type PickingResult = {
  date: string
  orderCount: number
  totalRevenue: number
  cashTotal: number
  cardTotal: number
  products: PickingProduct[]
  orders: PickingOrder[]
}

// Istanbul saatine göre YYYY-MM-DD
export const istanbulDay = (d: Date | string = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d))

export const normalizeDate = (v: unknown) => {
  const s = typeof v === 'string' ? v.trim() : ''
  return DATE_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) ? s : istanbulDay()
}

export const parseStatuses = (v: unknown, fallback = DEFAULT_PICKING_STATUSES): OrderStatus[] => {
  if (typeof v !== 'string' || !v.trim()) return fallback
  if (v.trim() === 'all') return ALL_STATUSES
  const list = v.split(',').map((s) => s.trim()).filter((s): s is OrderStatus => s in ORDER_STATUSES)
  return list.length ? list : fallback
}

// Türkiye 2016'dan beri sabit UTC+3 (yaz saati yok)
const dayRange = (date: string) => {
  const start = new Date(`${date}T00:00:00+03:00`)
  return { start: start.toISOString(), end: new Date(start.getTime() + 86_400_000).toISOString() }
}

// Diğer ekiplerin ekleyeceği alanlar (slotDate vb.) şemada varsa kullanılır
const orderFieldType = (payload: Payload, name: string) =>
  payload.collections.orders?.config.flattenedFields.find((f) => 'name' in f && f.name === name)?.type

const slotDay = (v: unknown): string | null => {
  if (!v) return null
  if (typeof v === 'string' && DATE_RE.test(v)) return v
  const t = Date.parse(String(v))
  return Number.isNaN(t) ? null : istanbulDay(new Date(t))
}

export const orderGrandTotal = (o: Order) => {
  const f = (o as any).finalTotal
  return typeof f === 'number' ? f : o.total
}

export async function getDayOrders(payload: Payload, date: string, statuses: OrderStatus[]): Promise<Order[]> {
  const { start, end } = dayRange(date)
  const createdIn: Where = { and: [{ createdAt: { greater_than_equal: start } }, { createdAt: { less_than: end } }] }
  const slotType = orderFieldType(payload, 'slotDate')
  const slotIn: Where | null =
    slotType === 'date'
      ? { and: [{ slotDate: { greater_than_equal: start } }, { slotDate: { less_than: end } }] }
      : slotType === 'text'
        ? { slotDate: { equals: date } }
        : null

  const { docs } = await payload.find({
    collection: 'orders',
    where: { and: [{ status: { in: statuses } }, slotIn ? { or: [createdIn, slotIn] } : createdIn] },
    sort: 'createdAt',
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  if (!slotType) return docs
  // Randevulu sipariş, oluşturulduğu güne değil teslim gününe aittir
  return docs.filter((o) => {
    const slot = slotDay((o as any).slotDate)
    return slot ? slot === date : istanbulDay(o.createdAt) === date
  })
}

export function aggregateProducts(orders: Order[]): PickingProduct[] {
  const map = new Map<string, PickingProduct & { orderIds: Set<number> }>()
  for (const o of orders) {
    for (const item of o.items ?? []) {
      const productId = item.product == null ? null : typeof item.product === 'object' ? item.product.id : item.product
      const key = `${productId ?? `n:${item.name}`}|${item.unit}`
      const row = map.get(key) ?? { productId, name: item.name, unit: item.unit, totalQty: 0, orderCount: 0, orderIds: new Set<number>() }
      row.totalQty = round2(row.totalQty + (Number(item.quantity) || 0))
      row.orderIds.add(o.id)
      map.set(key, row)
    }
  }
  return [...map.values()]
    .map(({ orderIds, ...r }) => ({ ...r, orderCount: orderIds.size }))
    .sort((a, b) => collator.compare(a.name, b.name) || collator.compare(a.unit, b.unit))
}

export async function getPicking(payload: Payload, opts: { date?: unknown; statuses?: OrderStatus[] } = {}): Promise<PickingResult> {
  const date = normalizeDate(opts.date)
  const orders = await getDayOrders(payload, date, opts.statuses ?? DEFAULT_PICKING_STATUSES)

  const courierIds = [...new Set(orders.map((o) => o.courier).filter((c): c is number => typeof c === 'number'))]
  const couriers = courierIds.length
    ? (await payload.find({ collection: 'couriers', where: { id: { in: courierIds } }, limit: courierIds.length, depth: 0, overrideAccess: true })).docs
    : []
  const courierName = (c: Order['courier']) =>
    c == null ? null : typeof c === 'object' ? c.name : (couriers.find((x) => x.id === c)?.name ?? null)

  let totalRevenue = 0
  let cashTotal = 0
  let cardTotal = 0
  for (const o of orders) {
    const t = orderGrandTotal(o)
    totalRevenue += t
    if (o.paymentMethod === 'cash') cashTotal += t
    else cardTotal += t
  }

  return {
    date,
    orderCount: orders.length,
    totalRevenue: round2(totalRevenue),
    cashTotal: round2(cashTotal),
    cardTotal: round2(cardTotal),
    products: aggregateProducts(orders),
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      neighborhood: o.neighborhood,
      total: orderGrandTotal(o),
      paymentMethod: o.paymentMethod,
      deliveryVehicle: o.deliveryVehicle ?? null,
      status: o.status,
      courierName: courierName(o.courier),
      createdAt: o.createdAt,
    })),
  }
}

export type PickingCategoryGroup = { categoryId: number | null; name: string; emoji: string | null; products: PickingProduct[] }

// Toplama sayfası için: ürünleri kategoriye göre grupla (kategori sırası = CMS sortOrder)
export async function groupByCategory(payload: Payload, products: PickingProduct[]): Promise<PickingCategoryGroup[]> {
  const ids = [...new Set(products.map((p) => p.productId).filter((id): id is number => id != null))]
  const docs = ids.length
    ? (await payload.find({ collection: 'products', where: { id: { in: ids } }, limit: ids.length, depth: 1, overrideAccess: true })).docs
    : []
  const groups = new Map<string, PickingCategoryGroup & { sort: number }>()
  for (const p of products) {
    const cat = docs.find((d) => d.id === p.productId)?.category
    const c = cat && typeof cat === 'object' ? cat : null
    const key = c ? String(c.id) : 'other'
    const g: PickingCategoryGroup & { sort: number } = groups.get(key) ?? {
      categoryId: c?.id ?? null,
      name: c?.name ?? 'Diğer',
      emoji: c?.emoji ?? null,
      sort: c ? ((c as any).sortOrder ?? 0) : Number.MAX_SAFE_INTEGER,
      products: [],
    }
    g.products.push(p)
    groups.set(key, g)
  }
  return [...groups.values()]
    .sort((a, b) => a.sort - b.sort || collator.compare(a.name, b.name))
    .map(({ sort, ...g }) => g)
}
