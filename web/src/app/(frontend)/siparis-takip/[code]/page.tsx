import type { Metadata } from 'next'

import { TrackView } from './TrackView'

export const metadata: Metadata = { title: 'Siparişim Nerede?', robots: { index: false } }

export default async function TrackPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ yeni?: string }> }) {
  const { code } = await params
  const { yeni } = await searchParams
  return (
    <div className="km-container km-section">
      <TrackView key={code} code={decodeURIComponent(code)} isNew={yeni === '1'} />
    </div>
  )
}
