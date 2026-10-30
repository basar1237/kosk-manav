import type { Metadata } from 'next'
import Link from 'next/link'

import { formatTL } from '@/shared/pricing'

import { requireAdmin } from '../auth'
import { OpsStyles } from '../OpsStyles'
import { PrintButton } from '../PrintButton'
import { type GroupKey, getReport, parseRange, type RangeKey, type ReportRange } from './data'

export const metadata: Metadata = { title: 'Raporlar', robots: { index: false, follow: false } }

const fmtQty = (n: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(n)
const fmtPct = (part: number, whole: number) => (whole ? `%${Math.round((part / whole) * 100)}` : '—')
const fmtDay = (d: string) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`))

const RANGES: { key: Exclude<RangeKey, 'ozel'>; label: string }[] = [
  { key: 'bugun', label: 'Bugün' },
  { key: '7', label: 'Son 7 gün' },
  { key: '30', label: 'Son 30 gün' },
]
const GROUPS: { key: GroupKey; label: string }[] = [
  { key: 'gun', label: 'Günlük' },
  { key: 'hafta', label: 'Haftalık' },
  { key: 'ay', label: 'Aylık' },
]

const href = (r: Pick<ReportRange, 'key' | 'from' | 'to'>, group?: GroupKey) => {
  const q = new URLSearchParams({ aralik: r.key })
  if (r.key === 'ozel') {
    q.set('bas', r.from)
    q.set('bit', r.to)
  }
  if (group) q.set('grup', group)
  return `/yonetim/rapor?${q}`
}

const pageCss = `
.ops-bar .ops-btn.on { background: #1f7f39; color: #fff; }
.ops-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
.ops-grid2 h2 { margin-top: 16px; }
.ops-wrap .ops-table { font-size: 15px; }
.ops-bar-cell { position: relative; min-width: 120px; }
.ops-bar-fill { position: absolute; left: 0; top: 4px; bottom: 4px; background: #d8f0dd; border-radius: 3px; }
.ops-bar-cell span { position: relative; }
.ops-stat.ops-hl { border-color: #1f7f39; background: #f3fbf5; }
@media print { @page { size: A4; margin: 12mm; } .ops-grid2 { display: block; } }
`

export default async function ReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { payload } = await requireAdmin('/yonetim/rapor')
  const range = parseRange(await searchParams)
  const r = await getReport(payload, range)
  const { totals } = r
  const maxBucket = Math.max(1, ...r.buckets.map((b) => b.revenue))
  const groupLabel = GROUPS.find((g) => g.key === range.group)!.label

  return (
    <div className="ops-wrap">
      <OpsStyles page={pageCss} />
      <div className="ops-bar ops-noprint">
        <Link href="/yonetim" className="ops-btn ops-ghost">
          ← Operasyon
        </Link>
        {RANGES.map((x) => (
          <Link key={x.key} href={href({ key: x.key, from: '', to: '' })} className={`ops-btn ops-ghost${range.key === x.key ? ' on' : ''}`}>
            {x.label}
          </Link>
        ))}
        <form method="get" action="/yonetim/rapor">
          <input type="hidden" name="aralik" value="ozel" />
          <label htmlFor="bas" className="ops-muted">
            Başlangıç
          </label>
          <input id="bas" type="date" name="bas" defaultValue={range.from} required />
          <label htmlFor="bit" className="ops-muted">
            Bitiş
          </label>
          <input id="bit" type="date" name="bit" defaultValue={range.to} required />
          <button type="submit" className={`ops-btn ops-ghost${range.key === 'ozel' ? ' on' : ''}`}>
            Göster
          </button>
        </form>
        <PrintButton />
      </div>

      <h1>Raporlar</h1>
      <div className="ops-muted">
        {range.from === range.to ? fmtDay(range.from) : `${fmtDay(range.from)} – ${fmtDay(range.to)}`} • {range.days} gün • Sipariş
        tarihine göre, Türkiye saati • Ciro: kesin tutar (yoksa sipariş tutarı), iptaller hariç
      </div>

      <div className="ops-stats">
        <div className="ops-stat">
          <b>{formatTL(r.quick.today)}</b>
          <span>Bugün • {r.quick.todayOrders} sipariş</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(r.quick.week)}</b>
          <span>Son 7 gün • {r.quick.weekOrders} sipariş</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(r.quick.month)}</b>
          <span>Son 30 gün • {r.quick.monthOrders} sipariş</span>
        </div>
      </div>

      <h2>Seçili aralık</h2>
      <div className="ops-stats">
        <div className="ops-stat ops-hl">
          <b>{formatTL(totals.revenue)}</b>
          <span>Ciro (iptal hariç)</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(totals.deliveredRevenue)}</b>
          <span>Teslim edilen ciro</span>
        </div>
        <div className="ops-stat">
          <b>{totals.live}</b>
          <span>Sipariş (iptal hariç)</span>
        </div>
        <div className="ops-stat">
          <b>{formatTL(totals.avgBasket)}</b>
          <span>Ortalama sepet</span>
        </div>
        <div className="ops-stat">
          <b>
            {totals.cancelled} <small>({fmtPct(totals.cancelled, totals.orders)})</small>
          </b>
          <span>İptal</span>
        </div>
        <div className="ops-stat">
          <b>{r.rating.avg != null ? `${fmtQty(r.rating.avg)} ★` : '—'}</b>
          <span>Ortalama puan • {r.rating.count} değerlendirme</span>
        </div>
      </div>

      <h2>Durumlara göre sipariş</h2>
      <div className="ops-stats">
        {r.statusCounts.map((s) => (
          <div className="ops-stat" key={s.status}>
            <b>{s.count}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      <h2>{groupLabel} ciro</h2>
      <div className="ops-bar ops-noprint">
        {GROUPS.map((g) => (
          <Link key={g.key} href={href(range, g.key)} className={`ops-btn ops-ghost${range.group === g.key ? ' on' : ''}`}>
            {g.label}
          </Link>
        ))}
      </div>
      <table className="ops-table">
        <thead>
          <tr>
            <th>{range.group === 'gun' ? 'Gün' : range.group === 'hafta' ? 'Hafta' : 'Ay'}</th>
            <th className="num">Sipariş</th>
            <th className="num">Ort. sepet</th>
            <th>Ciro</th>
          </tr>
        </thead>
        <tbody>
          {r.buckets.map((b) => (
            <tr key={b.key}>
              <td>{b.label}</td>
              <td className="num">{b.orders}</td>
              <td className="num">{b.orders ? formatTL(b.revenue / b.orders) : '—'}</td>
              <td className="ops-bar-cell">
                <div className="ops-bar-fill" style={{ width: `${(b.revenue / maxBucket) * 100}%` }} />
                <span>{formatTL(b.revenue)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ops-grid2">
        <section>
          <h2>Ödeme yöntemi</h2>
          <table className="ops-table">
            <thead>
              <tr>
                <th>Yöntem</th>
                <th className="num">Sipariş</th>
                <th className="num">Tutar</th>
                <th className="num">Pay</th>
              </tr>
            </thead>
            <tbody>
              {r.payments.map((p) => (
                <tr key={p.method}>
                  <td>{p.label}</td>
                  <td className="num">{p.orders}</td>
                  <td className="num">{formatTL(p.revenue)}</td>
                  <td className="num">{fmtPct(p.revenue, totals.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Puan dağılımı</h2>
          {r.rating.count === 0 ? (
            <p className="ops-muted">Bu aralıkta değerlendirme yok.</p>
          ) : (
            <table className="ops-table">
              <tbody>
                {r.rating.dist.map((d) => (
                  <tr key={d.star}>
                    <td>{'★'.repeat(d.star)}</td>
                    <td className="num">{d.count}</td>
                    <td className="num">{fmtPct(d.count, r.rating.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {r.issues.length > 0 && (
            <>
              <h2>Sorun bildirimleri</h2>
              <table className="ops-table">
                <tbody>
                  {r.issues.map((i) => (
                    <tr key={i.type}>
                      <td>{i.label}</td>
                      <td className="num">{i.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>
      </div>

      <div className="ops-grid2">
        <section>
          <h2>En çok satan (miktar)</h2>
          <ProductTable rows={r.topByQty} />
        </section>
        <section>
          <h2>En çok satan (ciro)</h2>
          <ProductTable rows={r.topByRevenue} />
        </section>
      </div>

      <h2>Kurye teslimatları</h2>
      {r.couriers.length === 0 ? (
        <p className="ops-muted">Bu aralıkta teslim edilen sipariş yok.</p>
      ) : (
        <table className="ops-table">
          <thead>
            <tr>
              <th>Kurye</th>
              <th className="num">Teslimat</th>
              <th className="num">Tutar</th>
              <th className="num">Tahsil edilen nakit</th>
              <th className="num">Puan</th>
            </tr>
          </thead>
          <tbody>
            {r.couriers.map((c) => (
              <tr key={c.name}>
                <td>{c.name}</td>
                <td className="num">{c.delivered}</td>
                <td className="num">{formatTL(c.revenue)}</td>
                <td className="num">{formatTL(c.cash)}</td>
                <td className="num">{c.ratingAvg != null ? `${fmtQty(c.ratingAvg)} ★ (${c.ratingCount})` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Mahallelere göre</h2>
      {r.neighborhoods.length === 0 ? (
        <p className="ops-muted">Bu aralıkta sipariş yok.</p>
      ) : (
        <table className="ops-table">
          <thead>
            <tr>
              <th>Mahalle</th>
              <th className="num">Sipariş</th>
              <th className="num">Ciro</th>
              <th className="num">Ort. sepet</th>
            </tr>
          </thead>
          <tbody>
            {r.neighborhoods.map((h) => (
              <tr key={h.name}>
                <td>{h.name}</td>
                <td className="num">{h.orders}</td>
                <td className="num">{formatTL(h.revenue)}</td>
                <td className="num">{formatTL(h.revenue / h.orders)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function ProductTable({ rows }: { rows: { key: string; name: string; unit: string; qty: number; revenue: number; orderCount: number }[] }) {
  if (rows.length === 0) return <p className="ops-muted">Bu aralıkta satış yok.</p>
  return (
    <table className="ops-table">
      <thead>
        <tr>
          <th>Ürün</th>
          <th className="num">Miktar</th>
          <th className="num">Ciro</th>
          <th className="num">Sipariş</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => (
          <tr key={p.key}>
            <td>{p.name}</td>
            <td className="num">
              {fmtQty(p.qty)} {p.unit}
            </td>
            <td className="num">{formatTL(p.revenue)}</td>
            <td className="num">{p.orderCount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
