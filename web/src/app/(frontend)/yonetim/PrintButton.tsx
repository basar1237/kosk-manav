'use client'

export function PrintButton({ label = 'Yazdır' }: { label?: string }) {
  return (
    <button type="button" className="ops-btn ops-noprint" onClick={() => window.print()}>
      🖨️ {label}
    </button>
  )
}
