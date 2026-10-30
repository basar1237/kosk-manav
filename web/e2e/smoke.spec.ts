import { expect, test, type Page } from '@playwright/test'

// Duman testi: ana sayfa → ürün listesi → sepete ekle → sepet → ödeme sayfası.
// GERÇEK SİPARİŞ VERİLMEZ ("Siparişi Onayla" butonuna tıklanmaz).
// Veritabanında en az bir stokta ürün olmalı (`pnpm seed`).

async function dismissCookieBar(page: Page) {
  const reject = page.getByRole('button', { name: 'Reddet' })
  if (await reject.isVisible().catch(() => false)) await reject.click()
}

test.describe('smoke', () => {
  test('home page renders', async ({ page }) => {
    const res = await page.goto('/')
    expect(res?.status()).toBeLessThan(400)
    await expect(page).toHaveTitle(/Köşk Manav/)
    await expect(page.locator('header').first()).toBeVisible()
  })

  test('product listing renders', async ({ page }) => {
    const res = await page.goto('/urunler')
    expect(res?.status()).toBeLessThan(400)
    await expect(page.getByRole('heading', { name: 'Tüm Ürünler' })).toBeVisible()
    await expect(page.locator('.km-pcard').first()).toBeVisible()
  })

  test('add to cart → cart → checkout page', async ({ page }) => {
    await page.goto('/urunler')
    await dismissCookieBar(page)

    // İlk stokta ürünün yüzen "sepete ekle" butonu (aria-label: "<ürün> sepete ekle")
    const addButton = page.getByRole('button', { name: /sepete ekle$/ }).first()
    await expect(addButton).toBeVisible()
    const label = (await addButton.getAttribute('aria-label')) ?? ''
    const productName = label.replace(/ sepete ekle$/, '')
    expect(productName).not.toBe('')
    await addButton.click()

    // Kart, sepetteki miktarı göstermeli
    const card = page.locator('.km-pcard').filter({ has: page.getByRole('link', { name: productName, exact: true }) }).first()
    await expect(card.getByText(/^Sepette:/)).toBeVisible()

    // Sepet sayfası ürünü listeler
    await page.goto('/sepet')
    await expect(page.getByText(productName, { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Sepetin boş')).toHaveCount(0)

    // Ödeme sayfası yüklenir (minimum tutar altında sepet butonu kapalı olabilir → doğrudan git)
    await page.goto('/odeme')
    await expect(page.getByRole('heading', { name: 'Siparişi Tamamla' }).first()).toBeVisible()
    await expect(page.getByLabel('Ad Soyad')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Siparişi Onayla' })).toBeVisible()
  })
})
