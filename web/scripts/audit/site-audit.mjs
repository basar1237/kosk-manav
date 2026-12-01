// Köşk Manav site denetimi (salt okunur).
// Sitemap'teki sayfaları tarar; başlık, açıklama, H1, canonical, dil, görsel alt metni,
// JSON-LD ve yanıt süresini kontrol eder. Ürün verisini herkese açık API'den okur.
// Kullanım (sunucu çalışırken): pnpm audit:site
// Ortam: AUDIT_BASE_URL (varsayılan http://localhost:3000), AUDIT_MAX_PAGES (varsayılan 80)
// Çıkış kodu: kritik hata varsa 1, yoksa 0.

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const BASE = (process.env.AUDIT_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '')
const MAX_PAGES = Number(process.env.AUDIT_MAX_PAGES || 80)
const TIMEOUT_MS = 15000
const today = new Date().toISOString().slice(0, 10)

/** @typedef {{ level: 'error' | 'warn', text: string }} Finding */

async function get(url) {
  const started = Date.now()
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': 'kosk-manav-audit/1.0' } })
    const body = await res.text()
    return { status: res.status, body, ms: Date.now() - started, contentType: res.headers.get('content-type') || '' }
  } catch (err) {
    return { status: 0, body: '', ms: Date.now() - started, error: String(err?.message || err) }
  } finally {
    clearTimeout(timer)
  }
}

/** Sitemap'teki mutlak adresleri BASE üzerine taşır: yalnızca yol ve sorgu kullanılır. */
function toLocal(url) {
  const u = new URL(url)
  return `${BASE}${u.pathname}${u.search}`
}

function auditHtml(html) {
  /** @type {Finding[]} */
  const findings = []

  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? ''
  if (!title) findings.push({ level: 'error', text: 'Başlık (title) yok' })
  else if (title.length > 70) findings.push({ level: 'warn', text: `Başlık çok uzun (${title.length} karakter)` })

  const desc = html.match(/<meta name="description" content="([^"]*)"/i)?.[1]?.trim() ?? ''
  if (!desc) findings.push({ level: 'warn', text: 'Meta açıklama yok' })
  else if (desc.length < 50 || desc.length > 160) findings.push({ level: 'warn', text: `Meta açıklama uzunluğu ${desc.length} (önerilen 50–160)` })

  const h1Count = (html.match(/<h1[\s>]/gi) || []).length
  if (h1Count === 0) findings.push({ level: 'warn', text: 'H1 başlığı yok' })
  if (h1Count > 1) findings.push({ level: 'warn', text: `Sayfada ${h1Count} adet H1 var` })

  const lang = html.match(/<html[^>]*\slang="([^"]+)"/i)?.[1]
  if (lang !== 'tr') findings.push({ level: 'warn', text: `html lang="${lang ?? 'yok'}" (beklenen: tr)` })

  if (!/<link rel="canonical"/i.test(html)) findings.push({ level: 'warn', text: 'Canonical bağlantı yok' })

  const imgs = html.match(/<img\b[^>]*>/gi) || []
  const noAlt = imgs.filter((tag) => !/\salt=/i.test(tag)).length
  if (noAlt > 0) findings.push({ level: 'warn', text: `${noAlt} görselde alt metni yok` })

  const jsonLd = (html.match(/application\/ld\+json/gi) || []).length

  return { title, descLength: desc.length, h1Count, noAlt, jsonLd, findings }
}

async function auditSitemap() {
  const res = await get(`${BASE}/sitemap.xml`)
  if (res.status !== 200) return { urls: [], error: `sitemap.xml yanıtı ${res.status || res.error}` }
  const urls = [...res.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => toLocal(m[1].trim()))
  return { urls: [...new Set(urls)] }
}

async function auditProducts() {
  /** @type {Finding[]} */
  const findings = []
  const res = await get(`${BASE}/api/products?limit=500&depth=0`)
  if (res.status !== 200) {
    findings.push({ level: 'error', text: `Ürün API yanıtı ${res.status || res.error}` })
    return { findings, count: 0 }
  }
  let data
  try {
    data = JSON.parse(res.body)
  } catch {
    findings.push({ level: 'error', text: 'Ürün API geçerli JSON döndürmedi' })
    return { findings, count: 0 }
  }
  const docs = Array.isArray(data.docs) ? data.docs : []
  const noImage = docs.filter((p) => !Array.isArray(p.images) || p.images.length === 0).length
  const noDesc = docs.filter((p) => !p.description || String(p.description).trim().length < 20).length
  const zeroPrice = docs.filter((p) => !(Number(p.price) > 0)).length
  if (noImage) findings.push({ level: 'warn', text: `${noImage} üründe görsel yok` })
  if (noDesc) findings.push({ level: 'warn', text: `${noDesc} üründe açıklama yok ya da çok kısa` })
  if (zeroPrice) findings.push({ level: 'error', text: `${zeroPrice} üründe fiyat 0 veya geçersiz` })
  return { findings, count: docs.length }
}

async function main() {
  console.log(`Denetim başlıyor: ${BASE}`)
  const sitemap = await auditSitemap()
  let urls = sitemap.urls
  if (!urls.includes(`${BASE}/`)) urls.unshift(`${BASE}/`)
  if (urls.length > MAX_PAGES) urls = urls.slice(0, MAX_PAGES)

  /** @type {{ url: string, status: number, ms: number, findings: Finding[], title: string }[]} */
  const pages = []
  for (const url of urls) {
    const res = await get(url)
    /** @type {Finding[]} */
    const findings = []
    if (res.status === 0) findings.push({ level: 'error', text: `Sayfa yüklenemedi: ${res.error}` })
    else if (res.status >= 400) findings.push({ level: 'error', text: `Durum kodu ${res.status}` })
    let title = ''
    if (res.status >= 200 && res.status < 400 && res.contentType.includes('text/html')) {
      const a = auditHtml(res.body)
      title = a.title
      findings.push(...a.findings)
    }
    if (res.ms > 3000) findings.push({ level: 'warn', text: `Yanıt süresi yavaş (${res.ms} ms)` })
    pages.push({ url, status: res.status, ms: res.ms, findings, title })
    console.log(`${String(res.status || 'ERR').padEnd(4)} ${String(res.ms).padStart(5)} ms  ${new URL(url).pathname}`)
  }

  const products = await auditProducts()

  const errors = [...pages.flatMap((p) => p.findings.map((f) => ({ ...f, where: p.url }))), ...products.findings.map((f) => ({ ...f, where: 'ürün API' }))].filter((f) => f.level === 'error')
  const warns = [...pages.flatMap((p) => p.findings.map((f) => ({ ...f, where: p.url }))), ...products.findings.map((f) => ({ ...f, where: 'ürün API' }))].filter((f) => f.level === 'warn')

  const lines = []
  lines.push(`# Site denetim raporu: ${today}`, '')
  lines.push(`- Taranan adres: ${BASE}`)
  lines.push(`- Taranan sayfa: ${pages.length} (sitemap'te ${sitemap.urls.length} adres bulundu)`)
  lines.push(`- Kritik hata: ${errors.length}`, `- Uyarı: ${warns.length}`)
  lines.push(`- Ürün sayısı (API): ${products.count}`, '')
  if (sitemap.error) lines.push(`> Uyarı: ${sitemap.error}`, '')

  lines.push('## Kritik hatalar', '')
  lines.push(errors.length ? errors.map((f) => `- ${f.text}: \`${f.where}\``).join('\n') : 'Yok.', '')
  lines.push('## Uyarılar', '')
  lines.push(warns.length ? warns.map((f) => `- ${f.text}: \`${f.where}\``).join('\n') : 'Yok.', '')
  lines.push('## Sayfa tablosu', '', '| Yol | Durum | Süre (ms) | Başlık |', '| --- | --- | --- | --- |')
  for (const p of pages) lines.push(`| \`${new URL(p.url).pathname}\` | ${p.status} | ${p.ms} | ${p.title.replace(/\|/g, '/') || '-'} |`)
  lines.push('')

  const dir = join(process.cwd(), 'reports')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `site-audit-${today}.md`)
  writeFileSync(file, lines.join('\n'), 'utf8')

  console.log(`\nKritik hata: ${errors.length}  Uyarı: ${warns.length}`)
  console.log(`Rapor: ${file}`)
  process.exitCode = errors.length > 0 ? 1 : 0
}

main().catch((err) => {
  console.error('Denetim çalıştırılamadı:', err)
  process.exitCode = 1
})
