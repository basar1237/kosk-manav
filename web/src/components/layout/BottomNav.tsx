'use client'

import { IconDiscount2, IconHome2, IconLayoutGrid, IconShoppingBag, IconUser } from '@tabler/icons-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { useAuth } from '@/components/auth/AuthProvider'
import { FreeDeliveryProgress, useLocalQuote } from '@/components/shop/FreeDeliveryProgress'
import { useHydrated } from '@/lib/useHydrated'
import { formatTL, type PricingSettings } from '@/shared/pricing'
import { useCart } from '@/store/cart'

// Panel / kurye ekranlarında uygulama kabuğu (alt menü, sepet çubuğu) gösterilmez
const SHELL_HIDDEN = ['/kurye', '/yonetim']
// Kendi alt çubuğu olan sayfalarda yüzen sepet çubuğu gösterilmez
const CART_BAR_HIDDEN = ['/sepet', '/odeme', '/siparis-takip', '/urun/']

export const isShellHidden = (pathname: string) => SHELL_HIDDEN.some((p) => pathname.startsWith(p))

/** Mobil alt menü (uygulama düzeni) + üstünde yüzen "sepete git" çubuğu */
export function BottomNav({ pricing }: { pricing: PricingSettings }) {
  const pathname = usePathname()
  const mounted = useHydrated()
  const { customer } = useAuth()
  const items = useCart((s) => s.items)
  const quote = useLocalQuote(pricing)
  if (isShellHidden(pathname)) return null

  const count = mounted ? items.length : 0
  const tabs = [
    { href: '/', label: 'Ana Sayfa', icon: IconHome2, active: pathname === '/' },
    { href: '/urunler', label: 'Kategoriler', icon: IconLayoutGrid, active: pathname.startsWith('/urunler') || pathname.startsWith('/kategori') },
    { href: '/kampanyalar', label: 'Kampanyalar', icon: IconDiscount2, active: pathname.startsWith('/kampanyalar') },
    { href: '/sepet', label: 'Sepetim', icon: IconShoppingBag, active: pathname.startsWith('/sepet'), badge: count },
    { href: customer ? '/hesabim' : '/giris', label: customer ? 'Hesabım' : 'Giriş', icon: IconUser, active: pathname.startsWith('/hesabim') || pathname.startsWith('/giris') },
  ]
  const showCartBar = count > 0 && !CART_BAR_HIDDEN.some((p) => pathname.startsWith(p))

  return (
    <div className="km-bottom" data-cartbar={showCartBar || undefined}>
      {showCartBar && (
        <Link href="/sepet" className="km-cartbar" aria-label={`Sepete git, ${count} ürün, ${formatTL(quote.total)}`}>
          <div className="km-cartbar-info">
            <span className="km-cartbar-count">{count}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <FreeDeliveryProgress quote={quote} compact />
            </div>
          </div>
          <span className="km-cartbar-cta">
            {formatTL(quote.total)}
            <small>Sepete git ›</small>
          </span>
        </Link>
      )}
      <nav className="km-bottomnav" aria-label="Alt menü">
        {tabs.map((t) => (
          <Link key={t.label} href={t.href} className="km-tab" data-active={t.active || undefined} aria-current={t.active ? 'page' : undefined}>
            <span className="km-tab-icon">
              <t.icon size={23} stroke={t.active ? 2.2 : 1.7} />
              {t.badge ? <span className="km-tab-badge">{t.badge}</span> : null}
            </span>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
