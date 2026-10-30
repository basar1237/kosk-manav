'use client'

import { Button, Group, Stack, Text, TextInput } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { isOrderNumber } from '@/shared/constants'

// Takip kodu doğrudan açılır. Sipariş no tahmin edilebilir → telefonun son 4 hanesi istenir, takip koduyla devam edilir.
export function TrackForm({ initialCode = '' }: { initialCode?: string }) {
  const router = useRouter()
  const [code, setCode] = useState(initialCode)
  const [last4, setLast4] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const clean = code.trim().toUpperCase()
  const byOrderNumber = isOrderNumber(clean)

  const submit = async () => {
    if (!clean) return
    if (!byOrderNumber) return router.push(`/siparis-takip/${encodeURIComponent(clean)}`)
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}?phone=${encodeURIComponent(last4)}`, { cache: 'no-store' })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.trackingCode) setError(j.error ?? 'Sipariş bulunamadı')
      else router.push(`/siparis-takip/${encodeURIComponent(j.trackingCode)}`)
    } catch {
      setError('Bağlantı hatası')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <Stack gap="xs">
        <Group wrap="nowrap" gap="xs" align="flex-end">
          <TextInput
            value={code}
            onChange={(e) => setCode(e.currentTarget.value)}
            placeholder="Örn. 7KQ2M9XA"
            style={{ flex: 1 }}
            leftSection={<IconSearch size={16} />}
          />
          {byOrderNumber && (
            <TextInput
              aria-label="Telefonunun son 4 hanesi"
              placeholder="Tel. son 4"
              inputMode="numeric"
              maxLength={4}
              w={110}
              value={last4}
              onChange={(e) => setLast4(e.currentTarget.value.replace(/\D/g, ''))}
            />
          )}
          <Button type="submit" size="md" loading={busy} disabled={byOrderNumber && last4.length !== 4}>
            Takip Et
          </Button>
        </Group>
        {byOrderNumber && !error && (
          <Text fz="xs" c="dimmed">
            Sipariş numarasıyla takipte güvenlik için telefon numaranın son 4 hanesini gir.
          </Text>
        )}
        {error && (
          <Text fz="xs" c="red">
            {error}
          </Text>
        )}
      </Stack>
    </form>
  )
}
