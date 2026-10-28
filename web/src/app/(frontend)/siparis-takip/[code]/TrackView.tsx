'use client'

import { Alert, Badge, Button, Grid, Group, Loader, Paper, Stack, Stepper, Text, Title } from '@mantine/core'
import { IconCircleCheck, IconPhone } from '@tabler/icons-react'
import { useCallback, useEffect, useState } from 'react'

import { MapView, type MapPoint } from '@/components/map/Map'
import { LinkButton } from '@/components/ui/links'
import { DELIVERY_VEHICLES, ORDER_FLOW, ORDER_STATUSES, PAYMENT_METHODS, type OrderStatus } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'

type TrackData = {
  orderNumber: string
  trackingCode: string
  status: OrderStatus
  statusHistory?: { status: OrderStatus; at: string }[]
  deliveryVehicle: 'motor' | 'car'
  neighborhood: string
  total: number
  paymentMethod: keyof typeof PAYMENT_METHODS
  itemCount: number
  createdAt: string
  deliveredAt?: string | null
  estimatedMinutes: number
  store: { lat: number; lng: number; name: string }
  courier: { name: string; vehicle: 'motor' | 'car'; phone: string | null; location: { lat: number; lng: number; updatedAt?: string } | null } | null
}

const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '')

export function TrackView({ code, isNew }: { code: string; isNew: boolean }) {
  const [data, setData] = useState<TrackData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(code)}`, { cache: 'no-store' })
      const j = await res.json()
      if (!res.ok) setError(j.error ?? 'Sipariş bulunamadı')
      else {
        setData(j)
        setError(null)
      }
    } catch {
      setError('Bağlantı hatası')
    }
  }, [code])

  // Yoldayken 10 sn'de bir, diğer durumlarda 30 sn'de bir yenile
  useEffect(() => {
    void load()
    const ms = data?.status === 'on_the_way' ? 10000 : 30000
    if (data?.status === 'delivered' || data?.status === 'cancelled') return
    const t = setInterval(load, ms)
    return () => clearInterval(t)
  }, [load, data?.status])

  if (error) {
    return (
      <Stack align="center" py={60}>
        <Text fz={60}>🔎</Text>
        <Title order={3}>{error}</Title>
        <LinkButton href="/siparis-takip" variant="light">
          Başka kod dene
        </LinkButton>
      </Stack>
    )
  }
  if (!data) {
    return (
      <Group justify="center" py={80}>
        <Loader color="forest" />
      </Group>
    )
  }

  const active = data.status === 'cancelled' ? -1 : ORDER_FLOW.indexOf(data.status)
  const at = (s: OrderStatus) => data.statusHistory?.filter((h) => h.status === s).at(-1)?.at
  const points: MapPoint[] = [{ lat: data.store.lat, lng: data.store.lng, kind: 'store', label: data.store.name }]
  if (data.courier?.location) points.push({ lat: data.courier.location.lat, lng: data.courier.location.lng, kind: 'courier', label: `Kurye ${data.courier.name}` })
  const eta = new Date(new Date(data.createdAt).getTime() + data.estimatedMinutes * 60000)

  return (
    <Stack gap="lg">
      {isNew && (
        <Alert color="forest" variant="light" radius="lg" icon={<IconCircleCheck />} title="Siparişin alındı! 🎉">
          Takip kodun <b>{data.trackingCode}</b>. Bu sayfadan kuryeni canlı izleyebilirsin.
        </Alert>
      )}

      <Group justify="space-between" align="flex-end">
        <div>
          <Text c="dimmed" fz="sm">
            Sipariş {data.orderNumber}
          </Text>
          <Title order={1} fz={{ base: 26, sm: 34 }} c="forest.8">
            {ORDER_STATUSES[data.status]}
          </Title>
        </div>
        {data.status !== 'delivered' && data.status !== 'cancelled' && (
          <Badge size="xl" variant="light" color="forest" radius="md">
            Tahmini {time(eta.toISOString())}
          </Badge>
        )}
      </Group>

      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Paper p="lg" withBorder>
            {data.status === 'cancelled' ? (
              <Text c="red" fw={700}>
                Bu sipariş iptal edildi.
              </Text>
            ) : (
              <Stepper active={data.status === 'delivered' ? ORDER_FLOW.length : active} orientation="vertical" color="forest" size="sm">
                {ORDER_FLOW.map((s) => (
                  <Stepper.Step key={s} label={ORDER_STATUSES[s]} description={time(at(s))} />
                ))}
              </Stepper>
            )}
          </Paper>
          <Paper p="lg" withBorder mt="md">
            <Stack gap={6} fz="sm">
              <Group justify="space-between">
                <Text c="dimmed">Tutar</Text>
                <Text fw={800}>{formatTL(data.total)}</Text>
              </Group>
              <Group justify="space-between">
                <Text c="dimmed">Ödeme</Text>
                <Text fw={600}>{PAYMENT_METHODS[data.paymentMethod]}</Text>
              </Group>
              <Group justify="space-between">
                <Text c="dimmed">Teslimat</Text>
                <Text fw={600}>
                  {DELIVERY_VEHICLES[data.deliveryVehicle]} • {data.neighborhood}
                </Text>
              </Group>
            </Stack>
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 7 }}>
          <MapView points={points} courierEmoji={data.courier?.vehicle === 'car' ? '🚚' : '🛵'} />
          {data.courier ? (
            <Paper p="md" withBorder mt="md">
              <Group justify="space-between">
                <Text fw={700}>
                  {data.courier.vehicle === 'car' ? '🚚' : '🛵'} Kuryen: {data.courier.name}
                </Text>
                {data.courier.phone && (
                  <Button component="a" href={`tel:${data.courier.phone}`} size="xs" leftSection={<IconPhone size={14} />} variant="light">
                    Ara
                  </Button>
                )}
              </Group>
              {!data.courier.location && data.status === 'on_the_way' && (
                <Text fz="xs" c="dimmed" mt={4}>
                  Kurye konumu birazdan görünecek…
                </Text>
              )}
            </Paper>
          ) : (
            <Text fz="sm" c="dimmed" mt="sm" ta="center">
              Siparişin hazırlanınca kurye atanacak ve konumu burada görünecek.
            </Text>
          )}
        </Grid.Col>
      </Grid>
    </Stack>
  )
}
