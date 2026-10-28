'use client'

import { Skeleton } from '@mantine/core'
import dynamic from 'next/dynamic'

// Leaflet window'a ihtiyaç duyar → sadece tarayıcıda yüklenir
export const MapView = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <Skeleton height={420} radius="lg" />,
})
export type { MapPoint } from './LeafletMap'
