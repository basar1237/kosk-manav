'use client'

import { Button, Group, Skeleton, Text } from '@mantine/core'
import { IconCurrentLocation, IconX } from '@tabler/icons-react'
import dynamic from 'next/dynamic'
import { useState } from 'react'

import { DEFAULT_STORE_LOCATION } from '@/shared/constants'

import type { LatLng } from './PinPicker'

const PinPicker = dynamic(() => import('./PinPicker'), { ssr: false, loading: () => <Skeleton height={220} radius="lg" /> })

/** Adres için opsiyonel harita pini: "Konumumu kullan" ya da haritaya dokun / işaretçiyi sürükle */
export function LocationPicker({ value, onChange, center = DEFAULT_STORE_LOCATION }: { value: LatLng | null; onChange: (p: LatLng | null) => void; center?: LatLng }) {
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setError('Cihazınız konum paylaşımını desteklemiyor')
      return
    }
    setLocating(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocating(false)
      },
      () => {
        setError('Konum alınamadı — haritaya dokunarak işaretleyebilirsiniz')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    )
  }

  return (
    <div>
      <Group justify="space-between" mb={6} gap="xs">
        <Text fz="sm" fw={600}>
          Kapını haritada işaretle <Text span fz="xs" c="dimmed" fw={400}>(isteğe bağlı)</Text>
        </Text>
        <Group gap={4}>
          {value && (
            <Button size="compact-xs" variant="subtle" color="gray" leftSection={<IconX size={12} />} onClick={() => onChange(null)}>
              Temizle
            </Button>
          )}
          <Button size="compact-sm" variant="light" leftSection={<IconCurrentLocation size={14} />} loading={locating} onClick={locate}>
            Konumumu kullan
          </Button>
        </Group>
      </Group>
      <div style={{ borderRadius: 16, overflow: 'hidden' }}>
        <PinPicker value={value} onChange={onChange} center={center} />
      </div>
      <Text fz="xs" c={error ? 'orange.8' : 'dimmed'} mt={4}>
        {error ?? (value ? 'İşaretçiyi sürükleyerek düzeltebilirsin' : 'Haritaya dokunarak kapının yerini işaretle')}
      </Text>
    </div>
  )
}
