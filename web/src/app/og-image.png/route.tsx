import { ImageResponse } from 'next/og'

// Sitenin varsayılan paylaşım görseli (WhatsApp, Facebook, X…): /og-image.png. Derlemede bir kez üretilir.
// opengraph-image.tsx dosya kuralı yerine sabit adresli route: route group içinde Next adrese hash
// ekliyor (/opengraph-image-xxxx), oysa bu görsel metadata ve JSON-LD'de elle kullanılıyor
// (components/seo/site.ts → DEFAULT_OG_IMAGE). Kendi görseli olan sayfalar (ürün, kategori) onu verir.
// Yazı tipi: next/og'un gömülü Geist'i (Türkçe karakterleri kapsar) — ağdan font indirmez.

export const dynamic = 'force-static'

const size = { width: 1200, height: 630 }
const GREEN = '#66bb6a'
const DARK = '#1f7f39'

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 90px',
          background: `linear-gradient(135deg, ${GREEN} 0%, #43a047 100%)`,
          color: '#ffffff',
          position: 'relative',
        }}
      >
        {/* dekor: sağ altta yumuşak daireler */}
        <div style={{ position: 'absolute', right: -120, bottom: -160, width: 520, height: 520, borderRadius: 520, background: 'rgba(255,255,255,0.12)', display: 'flex' }} />
        <div style={{ position: 'absolute', right: 140, top: -120, width: 300, height: 300, borderRadius: 300, background: 'rgba(255,255,255,0.08)', display: 'flex' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {/* logo: tenteli köşk + yaprak (components/Logo.tsx ile aynı çizim) */}
          <svg width="150" height="150" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="64" height="64" rx="18" fill="#ffffff" />
            <path d="M32 6c7 1 11 6 10 12-6 1-11-2-12-8 0-1.6.6-3 2-4Z" fill="#8bc34a" />
            <path d="M10 26 32 16l22 10H10Z" fill={DARK} />
            <path d="M10 26h44v5a5.5 5.5 0 0 1-11 0 5.5 5.5 0 0 1-11 0 5.5 5.5 0 0 1-11 0 5.5 5.5 0 0 1-11 0v-5Z" fill={GREEN} />
            <path d="M21 26v5a5.5 5.5 0 0 0 11 0v-5H21Zm22 0v5a5.5 5.5 0 0 0 11 0v-5H43Z" fill="#c6ec9a" />
            <rect x="13" y="40" width="38" height="14" rx="3" fill={DARK} />
            <circle cx="22" cy="40" r="5" fill="#e03131" />
            <circle cx="32" cy="39.5" r="5.5" fill="#f08c00" />
            <circle cx="42" cy="40" r="5" fill="#2f9e44" />
          </svg>
          <div style={{ display: 'flex', fontSize: 104, letterSpacing: -3, lineHeight: 1 }}>Köşk Manav</div>
        </div>

        <div style={{ display: 'flex', marginTop: 44, fontSize: 56, lineHeight: 1.15, maxWidth: 900 }}>Bahçeden kapına, taze ve hızlı</div>

        <div style={{ display: 'flex', marginTop: 40, gap: 16, fontSize: 30 }}>
          {['Osmaniye Merkez', 'Kurye ile teslimat', 'Kapıda ödeme'].map((t) => (
            <div key={t} style={{ display: 'flex', padding: '10px 24px', borderRadius: 999, background: 'rgba(255,255,255,0.2)', color: '#ffffff' }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  )
}
