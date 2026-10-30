'use client'

import { Alert, Badge, Button, Collapse, Grid, Group, Loader, Paper, Rating, Select, Stack, Stepper, Text, TextInput, Textarea, Title } from '@mantine/core'
import { IconCircleCheck, IconPhone } from '@tabler/icons-react'
import { useCallback, useEffect, useState } from 'react'

import { MapView, type MapPoint } from '@/components/map/Map'
import { LinkButton } from '@/components/ui/links'
import { DELIVERY_VEHICLES, ISSUE_TYPES, ORDER_FLOW, ORDER_STATUSES, PAYMENT_METHODS, type IssueType, type OrderStatus } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'

import { TrackForm } from '../TrackForm'

type TrackData = {
  orderNumber: string
  trackingCode: string
  status: OrderStatus
  statusHistory?: { status: OrderStatus; at: string }[]
  deliveryVehicle: 'motor' | 'car'
  neighborhood: string
  total: number
  finalTotal: number | null
  hasWeighed: boolean
  paymentMethod: keyof typeof PAYMENT_METHODS
  itemCount: number
  deliveryType: 'now' | 'scheduled'
  slotDate: string | null
  slotLabel: string | null
  rated: boolean
  rating: number | null
  createdAt: string
  deliveredAt?: string | null
  estimatedMinutes: number
  store: { lat: number; lng: number; name: string }
  courier: { name: string; vehicle: 'motor' | 'car'; phone: string | null; location: { lat: number; lng: number; updatedAt?: string } | null } | null
}

const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '')
const slotDay = (ymd: string | null) => (ymd ? new Date(`${ymd}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '')

// Teslimattan sonra kısa değerlendirme: yıldız + isteğe bağlı sorun bildirimi (telefonun son 4 hanesiyle)
function RateBox({ code, rated, initialRating }: { code: string; rated: boolean; initialRating: number | null }) {
  const [rating, setRating] = useState(initialRating ?? 0)
  const [comment, setComment] = useState('')
  const [showIssue, setShowIssue] = useState(false)
  const [issueType, setIssueType] = useState<IssueType | null>(null)
  const [issueNote, setIssueNote] = useState('')
  const [last4, setLast4] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(rated)
  const [error, setError] = useState<string | null>(null)

  if (done) {
    return (
      <Paper p="md" withBorder>
        <Group gap="sm">
          <Rating value={rating || initialRating || 0} readOnly color="forest" />
          <Text fz="sm" c="dimmed">
            Değerlendirmen için teşekkürler!
          </Text>
        </Group>
      </Paper>
    )
  }

  const send = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/orders/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingCode: code, phoneLast4: last4, rating, comment, issueType: showIssue ? issueType : undefined, issueNote: showIssue ? issueNote : undefined }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) setError(j.error ?? 'Gönderilemedi')
      else setDone(true)
    } catch {
      setError('Bağlantı hatası')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Paper p="md" withBorder>
      <Stack gap="xs">
        <Group justify="space-between">
          <Text fw={800} c="forest.8">
            Siparişin nasıldı?
          </Text>
          <Rating value={rating} onChange={setRating} size="lg" color="forest" />
        </Group>
        {rating > 0 && (
          <>
            <Textarea placeholder="Yorumun (isteğe bağlı)" autosize minRows={1} value={comment} onChange={(e) => setComment(e.currentTarget.value)} />
            <Button variant="subtle" color="gray" size="compact-xs" onClick={() => setShowIssue((v) => !v)} style={{ alignSelf: 'flex-start' }}>
              {showIssue ? 'Sorun bildirmekten vazgeç' : 'Bir sorun mu vardı?'}
            </Button>
            <Collapse in={showIssue}>
              <Stack gap="xs">
                <Select
                  placeholder="Sorun türü"
                  data={Object.entries(ISSUE_TYPES).map(([value, label]) => ({ value, label }))}
                  value={issueType}
                  onChange={(v) => setIssueType(v as IssueType | null)}
                />
                <Textarea placeholder="Kısaca anlat" autosize minRows={1} value={issueNote} onChange={(e) => setIssueNote(e.currentTarget.value)} />
              </Stack>
            </Collapse>
            <Group gap="xs" align="flex-end" wrap="nowrap">
              <TextInput
                label="Telefonunun son 4 hanesi"
                inputMode="numeric"
                maxLength={4}
                w={170}
                value={last4}
                onChange={(e) => setLast4(e.currentTarget.value.replace(/\D/g, ''))}
              />
              <Button color="forest" loading={busy} disabled={last4.length !== 4} onClick={send}>
                Gönder
              </Button>
            </Group>
            {error && (
              <Text fz="xs" c="red">
                {error}
              </Text>
            )}
          </>
        )}
      </Stack>
    </Paper>
  )
}

export function TrackView({ code, isNew }: { code: string; isNew: boolean }) {
  const [data, setData] = useState<TrackData | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Sipariş no ile açıldıysa sunucu telefon doğrulaması ister → formda son 4 hane sorulur
  const [needsPhone, setNeedsPhone] = useState(false)

  // State yalnızca yanıt geldiğinde (promise callback'lerinde) güncellenir
  const load = useCallback(
    () =>
      fetch(`/api/orders/track/${encodeURIComponent(code)}`, { cache: 'no-store' })
        .then(async (res) => ({ res, j: await res.json() }))
        .then(({ res, j }) => {
          if (!res.ok) {
            setError(j.error ?? 'Sipariş bulunamadı')
            setNeedsPhone(Boolean(j.needsPhone))
          } else {
            setData(j)
            setError(null)
          }
        })
        .catch(() => setError('Bağlantı hatası')),
    [code],
  )

  // Yoldayken 10 sn'de bir, diğer durumlarda 30 sn'de bir yenile
  useEffect(() => {
    void load()
    const ms = data?.status === 'on_the_way' ? 10000 : 30000
    if (needsPhone || data?.status === 'delivered' || data?.status === 'cancelled') return
    const t = setInterval(load, ms)
    return () => clearInterval(t)
  }, [load, data?.status, needsPhone])

  if (needsPhone) {
    return (
      <Paper p="xl" withBorder maw={520} mx="auto">
        <Text fw={700} mb="sm">
          Sipariş {code}
        </Text>
        <TrackForm initialCode={code} />
      </Paper>
    )
  }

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
  const scheduled = data.deliveryType === 'scheduled' && data.slotLabel
  const finalDiffers = data.finalTotal != null && data.finalTotal !== data.total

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
            {scheduled ? `${slotDay(data.slotDate)} ${data.slotLabel!.replace('-', '–')}` : `Tahmini ${time(eta.toISOString())}`}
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
                <Text c="dimmed">{data.hasWeighed && !finalDiffers ? 'Tahmini tutar' : 'Tutar'}</Text>
                {finalDiffers ? (
                  <Group gap={6}>
                    <Text td="line-through" c="dimmed" fz="sm">
                      {formatTL(data.total)}
                    </Text>
                    <Text fw={800} c="forest.8">
                      {formatTL(data.finalTotal!)}
                    </Text>
                  </Group>
                ) : (
                  <Text fw={800}>{formatTL(data.total)}</Text>
                )}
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
          {data.status === 'delivered' && (
            <Stack mt="md">
              <RateBox code={data.trackingCode} rated={data.rated} initialRating={data.rating} />
            </Stack>
          )}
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
