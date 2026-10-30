import type { Payload, PayloadRequest } from 'payload'

import { notifyAdmin } from './notify'

// Stok takibi: ürünün stockQty alanı doluysa takip edilir (boş = sınırsız). Miktar ürünün biriminde (kg/adet…).

type StockLine = { product?: number | string | { id: number | string } | null; quantity: number }

const round3 = (n: number) => Math.round(n * 1000) / 1000
const productId = (p: StockLine['product']) => (p && typeof p === 'object' ? p.id : p)

/** Aynı ürün birden çok satırda olabilir → ürün başına toplam miktar */
export function sumByProduct(lines: StockLine[]) {
  const totals = new Map<string, number>()
  for (const l of lines) {
    const id = productId(l.product)
    if (id == null || !(Number(l.quantity) > 0)) continue
    totals.set(String(id), round3((totals.get(String(id)) ?? 0) + Number(l.quantity)))
  }
  return totals
}

/** Takipli ürünlerin stoğunu düşer; eşiğe/0'a inenler için yöneticiye haber verir. 0'da Products hook'u satışa kapatır. */
export async function deductStock(payload: Payload, lines: StockLine[], req?: PayloadRequest) {
  const warnings: string[] = []
  for (const [id, qty] of sumByProduct(lines)) {
    const p = await payload.findByID({ collection: 'products', id, depth: 0, overrideAccess: true, req }).catch(() => null)
    if (!p || p.stockQty == null) continue
    const next = round3(Math.max(0, p.stockQty - qty))
    await payload.update({ collection: 'products', id: p.id, data: { stockQty: next }, overrideAccess: true, req })
    const t = p.lowStockThreshold
    if (next <= 0) warnings.push(`• ${p.name}: TÜKENDİ — satışa kapatıldı`)
    else if (t != null && next <= t && p.stockQty > t) warnings.push(`• ${p.name}: ${next} ${p.unit} kaldı (uyarı eşiği ${t})`)
  }
  if (warnings.length) {
    await notifyAdmin(payload, { subject: `📦 Stok azaldı (${warnings.length} ürün)`, lines: [...warnings, '', 'Panelden stok miktarını güncelleyin.'] })
  }
}

/** İptalde düşülen miktarları geri ekler (sadece hâlâ takipli ürünlerde) */
export async function restoreStock(payload: Payload, lines: StockLine[], req?: PayloadRequest) {
  for (const [id, qty] of sumByProduct(lines)) {
    const p = await payload.findByID({ collection: 'products', id, depth: 0, overrideAccess: true, req }).catch(() => null)
    if (!p || p.stockQty == null) continue
    await payload.update({ collection: 'products', id: p.id, data: { stockQty: round3(p.stockQty + qty) }, overrideAccess: true, req })
  }
}
