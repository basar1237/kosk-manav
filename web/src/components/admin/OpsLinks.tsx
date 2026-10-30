// Payload paneline operasyon kısayolları (beforeDashboard / beforeListTable)
const linkStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 14px',
  borderRadius: 8,
  border: '1px solid #1f7f39',
  color: '#1f7f39',
  fontWeight: 700,
  textDecoration: 'none',
} as const

export function OpsLinks() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 0 16px' }}>
      <a href="/yonetim/toplama" target="_blank" rel="noopener" style={linkStyle}>
        📋 Toplama Listesi
      </a>
      <a href="/yonetim" target="_blank" rel="noopener" style={linkStyle}>
        🧾 Operasyon
      </a>
      <a href="/yonetim/rapor" target="_blank" rel="noopener" style={linkStyle}>
        📊 Raporlar
      </a>
    </div>
  )
}

export default OpsLinks
