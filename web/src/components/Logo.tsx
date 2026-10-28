// Köşk Manav logosu: tenteli bir köşk (manav tezgâhı) + üstünde yaprak.
type Props = { size?: number; withText?: boolean; inverted?: boolean }

export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <rect width="64" height="64" rx="18" fill="#2fb552" />
      {/* yaprak */}
      <path d="M32 6c7 1 11 6 10 12-6 1-11-2-12-8 0-1.6.6-3 2-4Z" fill="#c6ec9a" />
      <path d="M31 18c0-4 1-7 3-10" stroke="#2fb552" strokeWidth="1.6" strokeLinecap="round" />
      {/* çatı */}
      <path d="M10 26 32 16l22 10H10Z" fill="#ffffff" />
      {/* tente (dalgalı) */}
      <path
        d="M10 26h44v5a5.5 5.5 0 0 1-11 0 5.5 5.5 0 0 1-11 0 5.5 5.5 0 0 1-11 0 5.5 5.5 0 0 1-11 0v-5Z"
        fill="#c6ec9a"
      />
      <path d="M21 26v5a5.5 5.5 0 0 0 11 0v-5H21Zm22 0v5a5.5 5.5 0 0 0 11 0v-5H43Z" fill="#ffffff" />
      {/* tezgâh */}
      <rect x="13" y="40" width="38" height="14" rx="3" fill="#ffffff" />
      <circle cx="22" cy="40" r="5" fill="#e03131" />
      <circle cx="32" cy="39.5" r="5.5" fill="#f08c00" />
      <circle cx="42" cy="40" r="5" fill="#2f9e44" />
      <rect x="13" y="45" width="38" height="2.5" fill="#d6f3dd" />
    </svg>
  )
}

export function Logo({ size = 44, withText = true, inverted = false }: Props) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} />
      {withText && (
        <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <span style={{ whiteSpace: 'nowrap', fontWeight: 900, fontSize: size * 0.48, letterSpacing: -0.5, color: inverted ? '#fff' : '#1f7f39' }}>
            Köşk<span style={{ color: inverted ? '#c6ec9a' : '#43c260' }}> Manav</span>
          </span>
          <span style={{ whiteSpace: 'nowrap', fontSize: size * 0.24, fontWeight: 600, color: inverted ? 'rgba(255,255,255,.75)' : '#6b7f74', marginTop: 3 }}>
            Osmaniye • Taze & Hızlı
          </span>
        </span>
      )}
    </span>
  )
}
