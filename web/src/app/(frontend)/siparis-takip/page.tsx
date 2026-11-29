import { Paper, Text } from '@mantine/core'
import type { Metadata } from 'next'

import { PageHeader } from '@/components/ui/PageHeader'

import { TrackForm } from './TrackForm'

export const metadata: Metadata = { title: 'Sipariş & Kurye Takip', robots: { index: false } }

export default function TrackLandingPage() {
  return (
    <>
      <PageHeader image="kurye" title="Sipariş Takip" crumbs={[{ label: 'Sipariş Takip' }]} />
      <div className="km-container km-section">
        <Paper p="xl" withBorder maw={520} mx="auto">
          <Text fw={700} mb="sm">
            Takip kodunu veya sipariş numaranı gir
          </Text>
          <TrackForm />
        </Paper>
      </div>
    </>
  )
}
