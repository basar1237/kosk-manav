import { chromium } from '@playwright/test'
const B = process.argv[2]
const pages = ['/', '/urunler', '/urun/domates', '/kategori/sebzeler', '/sepet', '/odeme', '/kampanyalar', '/mevsim-meyveleri', '/hakkimizda', '/iletisim', '/konum', '/toplu-siparis', '/siparis-takip', '/kurye', '/giris']
const browser = await chromium.launch()
for (const w of [360, 390, 768]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 768, hasTouch: w < 768 })
  const page = await ctx.newPage()
  const bad = []
  for (const p of pages) {
    await page.goto(B + p, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {})
    await page.waitForTimeout(800)
    const r = await page.evaluate(() => {
      const sw = document.documentElement.scrollWidth
      const vw = window.innerWidth
      const offenders = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > vw + 1 && getComputedStyle(el).position !== 'fixed').slice(0, 3).map((el) => el.tagName + '.' + String(el.className).slice(0, 40))
      return { sw, vw, offenders }
    })
    if (r.sw > r.vw + 1) bad.push(`${p} (${r.sw}>${r.vw}) ${r.offenders.join(', ')}`)
  }
  console.log(`${w}px:`, bad.length ? '\n  ' + bad.join('\n  ') : 'TAŞMA YOK ✓')
  await ctx.close()
}
await browser.close()
