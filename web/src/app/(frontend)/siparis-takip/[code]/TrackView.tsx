'use client'

import { Alert, Badge, Button, Collapse, Grid, Group, Loader, Paper, Rating, Select, Stack, Text, TextInput, Textarea, Title } from '@mantine/core'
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
  const done = data.status === 'delivered'
  const cancelled = data.status === 'cancelled'
  const vehicleEmoji = data.deliveryVehicle === 'car' ? '🚚' : '🛵'
  const headline: Record<OrderStatus, string> = {
    pending: 'Siparişin alındı',
    confirmed: 'Siparişin onaylandı',
    preparing: 'Siparişin hazırlanıyor',
    on_the_way: 'Kuryen yolda',
    delivered: 'Teslim edildi, afiyet olsun!',
    cancelled: 'Sipariş iptal edildi',
  }
  const subline: Record<OrderStatus, string> = {
    pending: 'Dükkân siparişini birazdan onaylayacak.',
    confirmed: 'Ürünlerin tezgâhtan seçilmeye başlanacak.',
    preparing: 'En tazelerini seçip tartıyoruz.',
    on_the_way: `${vehicleEmoji} Kuryen ${data.neighborhood} adresine doğru geliyor.`,
    delivered: data.deliveredAt ? `${time(data.deliveredAt)} itibarıyla teslim edildi.` : 'Siparişin teslim edildi.',
    cancelled: 'Bir sorun olduğunu düşünüyorsan bizi arayabilirsin.',
  }

  return (
    <Stack gap="lg">
      {isNew && (
        <Alert color="forest" variant="light" radius="lg" icon={<IconCircleCheck />} title="Siparişin alındı! 🎉">
          Takip kodun <b>{data.trackingCode}</b>. Bu sayfadan kuryeni canlı izleyebilirsin.
        </Alert>
      )}

      <div className="km-track-hero" data-state={done ? 'delivered' : cancelled ? 'cancelled' : 'active'}>
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
          <div style={{ minWidth: 0 }}>
            <Text fz="sm" fw={600} c="rgba(255,255,255,.8)">
              Sipariş {data.orderNumber}
            </Text>
            <Title order={1} fz={{ base: 25, sm: 34 }} c="white" lh={1.15} mt={4}>
              {headline[data.status]}
            </Title>
            <Text c="rgba(255,255,255,.88)" mt={6} fz={{ base: 'sm', sm: 'md' }}>
              {subline[data.status]}
            </Text>
          </div>
          {!done && !cancelled && (
            <div className="km-track-eta">
              <small>{scheduled ? slotDay(data.slotDate) : 'Tahmini varış'}</small>
              <b>{scheduled ? data.slotLabel!.replace('-', '–') : time(eta.toISOString())}</b>
            </div>
          )}
        </Group>
        {!cancelled && (
          <div className="km-track-steps" aria-label="Sipariş durumu">
            {ORDER_FLOW.map((s, i) => {
              const isDone = done || i < active
              const isCurrent = !done && i === active
              return (
                <div key={s} className="km-track-step" data-done={isDone || isCurrent || undefined} data-current={isCurrent || undefined}>
                  <i />
                  <span>
                    {ORDER_STATUSES[s]}
                    {at(s) && <em> · {time(at(s))}</em>}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Grid gutter="lg">
        <Grid.Col span={{ base: 12, md: 7 }} order={{ base: 1, md: 2 }}>
          <Stack gap="md">
            {data.courier ? (
              <div className="km-panel" style={{ padding: 14 }}>
                <div className="km-courier">
                  <div className="km-courier-avatar">{data.courier.vehicle === 'car' ? '🚚' : '🛵'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Text fz="xs" c="dimmed">
                      Kuryen
                    </Text>
                    <Text fw={800}>{data.courier.name}</Text>
                    {!data.courier.location && data.status === 'on_the_way' && (
                      <Text fz="xs" c="dimmed">
                        Konum birazdan görünecek…
                      </Text>
                    )}
                  </div>
                  {data.courier.phone && (
                    <Button component="a" href={`tel:${data.courier.phone}`} leftSection={<IconPhone size={16} />} variant="light" radius="xl">
                      Ara
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              !done &&
              !cancelled && (
                <div className="km-panel" style={{ padding: 14 }}>
                  <div className="km-courier">
                    <div className="km-courier-avatar">🧺</div>
                    <Text fz="sm" c="dark.6">
                      Siparişin hazırlanınca kurye atanacak; konumunu burada canlı göreceksin.
                    </Text>
                  </div>
                </div>
              )
            )}
            <MapView points={points} courierEmoji={vehicleEmoji} />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }} order={{ base: 2, md: 1 }}>
          <Stack gap="md">
            {done && <RateBox code={data.trackingCode} rated={data.rated} initialRating={data.rating} />}
            <div className="km-panel" style={{ padding: 18 }}>
              <Text fw={800} mb="sm">
                Sipariş bilgileri
              </Text>
              <Stack gap={10}>
                <Group justify="space-between">
                  <Text c="dimmed" fz="sm">
                    {data.hasWeighed && !finalDiffers ? 'Tahmini tutar' : 'Tutar'}
                  </Text>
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
                  <Text c="dimmed" fz="sm">
                    Ürün
                  </Text>
                  <Text fw={600} fz="sm">
                    {data.itemCount} çeşit
                  </Text>
                </Group>
                <Group justify="space-between">
                  <Text c="dimmed" fz="sm">
                    Ödeme
                  </Text>
                  <Text fw={600} fz="sm">
                    {PAYMENT_METHODS[data.paymentMethod]}
                  </Text>
                </Group>
                <Group justify="space-between">
                  <Text c="dimmed" fz="sm">
                    Teslimat
                  </Text>
                  <Text fw={600} fz="sm">
                    {DELIVERY_VEHICLES[data.deliveryVehicle]} · {data.neighborhood}
                  </Text>
                </Group>
                <Group justify="space-between">
                  <Text c="dimmed" fz="sm">
                    Takip kodu
                  </Text>
                  <Badge variant="light" color="gray" radius="sm" size="lg" style={{ fontFamily: 'monospace' }}>
                    {data.trackingCode}
                  </Badge>
                </Group>
              </Stack>
              {data.hasWeighed && !done && (
                <Text fz="xs" c="dimmed" mt="sm">
                  Tartılı ürünlerde kesin tutar teslimatta belli olur.
                </Text>
              )}
            </div>
            <Group gap="xs" grow>
              <LinkButton href="/" variant="default">
                Alışverişe dön
              </LinkButton>
              <LinkButton href="/iletisim" variant="light">
                Yardım
              </LinkButton>
            </Group>
          </Stack>
        </Grid.Col>
      </Grid>
    </Stack>
  )
}
