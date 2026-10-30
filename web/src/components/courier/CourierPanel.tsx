'use client'

import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Center,
  Collapse,
  Group,
  Loader,
  Modal,
  NumberInput,
  Paper,
  PasswordInput,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import {
  IconAdjustments,
  IconAlertCircle,
  IconBellOff,
  IconCalendarTime,
  IconCar,
  IconCash,
  IconCircleCheck,
  IconCreditCard,
  IconLogout,
  IconMapPin,
  IconMotorbike,
  IconNavigation,
  IconPhone,
  IconRefresh,
  IconRoute,
  IconHandOff,
} from '@tabler/icons-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { StatusBadge } from '@/components/account/StatusBadge'
import { useAuth } from '@/components/auth/AuthProvider'
import { loginErrorOf } from '@/lib/loginError'
import type { Courier, Order } from '@/payload-types'
import { PAYMENT_METHODS, SUBSTITUTION_PREFS, UNITS, type PaymentMethod, type SubstitutionPref, type Unit } from '@/shared/constants'
import { computeFinalTotal, formatTL } from '@/shared/pricing'

const SEND_EVERY_MS = 10_000
const REFRESH_EVERY_MS = 20_000
const SHARE_KEY = 'km-courier-sharing'

const postLocation = (body: { lat?: number; lng?: number; heading?: number | null; online: boolean }) =>
  fetch('/api/couriers/location', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const timeTR = (d: Date) => new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(d)

export function CourierPanel() {
  const [courier, setCourier] = useState<Courier | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    fetch('/api/couriers/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => setCourier(j?.user ?? null))
      .catch(() => setCourier(null))
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return (
      <Center py={100}>
        <Loader color="forest" />
      </Center>
    )
  }
  return courier ? <Dashboard courier={courier} onLogout={() => setCourier(null)} /> : <CourierLogin onLogin={setCourier} />
}

function CourierLogin({ onLogin }: { onLogin: (c: Courier) => void }) {
  const { refresh } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: {
      email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Geçerli bir e-posta girin'),
      password: (v) => (v ? null : 'Şifrenizi girin'),
    },
  })

  const onSubmit = form.onSubmit(async (v) => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/couriers/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: v.email.trim(), password: v.password }),
      })
      if (!res.ok) {
        setError(await loginErrorOf(res))
        return
      }
      const j = await res.json()
      onLogin(j.user)
      // Kurye girişi müşteri oturum çerezinin yerine geçer → başlığı senkronla
      void refresh()
    } catch {
      setError('E-posta veya şifre hatalı')
    } finally {
      setSubmitting(false)
    }
  })

  return (
    <Paper p={{ base: 'lg', sm: 36 }} withBorder shadow="sm" maw={440} mx="auto" w="100%">
      <Stack gap={4} mb="lg" align="center" ta="center">
        <ThemeIcon size={64} radius="xl" color="lime">
          <IconMotorbike size={36} color="#1f7f39" />
        </ThemeIcon>
        <Title order={2} c="forest.8" fz={24} mt="xs">
          Kurye Girişi
        </Title>
        <Text c="dimmed" fz="sm">
          Size atanan siparişleri görmek ve konum paylaşmak için giriş yapın.
        </Text>
      </Stack>
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          {error && (
            <Alert color="red" icon={<IconAlertCircle size={18} />} radius="md">
              {error}
            </Alert>
          )}
          <TextInput label="E-posta" type="email" autoComplete="username" size="lg" {...form.getInputProps('email')} />
          <PasswordInput label="Şifre" autoComplete="current-password" size="lg" {...form.getInputProps('password')} />
          <Button type="submit" size="lg" loading={submitting} fullWidth>
            Giriş Yap
          </Button>
        </Stack>
      </form>
      <Text ta="center" fz="xs" c="dimmed" mt="lg">
        Kurye hesapları mağaza tarafından oluşturulur. Müşteri misiniz?{' '}
        <Anchor href="/giris" fz="xs" c="forest.7">
          Müşteri girişi
        </Anchor>
      </Text>
    </Paper>
  )
}

// Paylaşım açıkken sayfa yenilendiyse kaldığı yerden devam edilir
const wasSharing = () => {
  try {
    return typeof window !== 'undefined' && 'geolocation' in navigator && localStorage.getItem(SHARE_KEY) === '1'
  } catch {
    return false
  }
}

function useLocationSharing() {
  // Dashboard yalnızca istemcide (oturum kontrolü bittikten sonra) çizilir → localStorage ilk render'da okunabilir
  const [resume] = useState(wasSharing)
  const [sharing, setSharing] = useState(resume)
  const [lastSent, setLastSent] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)
  const watchId = useRef<number | null>(null)
  const lastSentAt = useRef(0)
  const wakeLock = useRef<{ release: () => Promise<void> } | null>(null)

  const stopWatch = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    watchId.current = null
    void wakeLock.current?.release().catch(() => {})
    wakeLock.current = null
  }

  // Konum izleme + ekran kilidi (yalnızca tarayıcı API'leri; state'i callback'lerde günceller)
  const watch = useCallback(() => {
    lastSentAt.current = 0
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now()
        if (now - lastSentAt.current < SEND_EVERY_MS) return
        lastSentAt.current = now
        const { latitude: lat, longitude: lng, heading } = pos.coords
        postLocation({ lat, lng, heading: Number.isFinite(heading) ? heading : null, online: true })
          .then((r) => {
            if (r.ok) setLastSent(new Date())
            else setError('Konum gönderilemedi (oturum düşmüş olabilir).')
          })
          .catch(() => setError('Konum gönderilemedi, internet bağlantınızı kontrol edin.'))
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setError('Konum izni verilmedi. Tarayıcı ayarlarından bu siteye konum izni verin.')
          stopWatch()
          setSharing(false)
          try {
            localStorage.removeItem(SHARE_KEY)
          } catch {}
        } else {
          setError('Konum alınamıyor, sinyal bekleniyor…')
        }
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    )
    // Ekran kapanmasın (destekleyen tarayıcılarda)
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock
      ?.request('screen')
      .then((l) => (wakeLock.current = l))
      .catch(() => {})
  }, [])

  const start = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('Bu cihaz konum paylaşımını desteklemiyor.')
      return
    }
    setError(null)
    watch()
    setSharing(true)
    try {
      localStorage.setItem(SHARE_KEY, '1')
    } catch {}
  }, [watch])

  const stop = useCallback(async () => {
    stopWatch()
    setSharing(false)
    try {
      localStorage.removeItem(SHARE_KEY)
    } catch {}
    await postLocation({ online: false }).catch(() => {})
  }, [])

  // Sayfa yenilense de paylaşım açık kalsın
  useEffect(() => {
    if (resume) watch()
    return () => stopWatch()
  }, [resume, watch])

  return { sharing, lastSent, error, start, stop }
}

function Dashboard({ courier, onLogout }: { courier: Courier; onLogout: () => void }) {
  const { refresh } = useAuth()
  const loc = useLocationSharing()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [confirm, setConfirm] = useState<{ order: Order; status: 'on_the_way' | 'delivered' } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () =>
      fetch('/api/orders?where[status][in]=confirmed,preparing,on_the_way&depth=0&sort=createdAt&limit=50', { credentials: 'include' })
        .then((res) => {
          if (!res.ok) throw new Error()
          return res.json()
        })
        .then((j) => {
          setOrders(j.docs ?? [])
          setLoadError(false)
          setUpdatedAt(new Date())
        })
        .catch(() => {
          setLoadError(true)
          setOrders((o) => o ?? [])
        }),
    [],
  )

  useEffect(() => {
    void load()
    const t = setInterval(() => void load(), REFRESH_EVERY_MS)
    const onVisible = () => document.visibilityState === 'visible' && void load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  const doUpdate = async () => {
    if (!confirm) return
    setBusy(true)
    try {
      const res = await fetch('/api/orders/courier-update', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: confirm.order.id, status: confirm.status }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j?.error || 'İşlem yapılamadı')
      notifications.show({
        color: 'forest',
        title: confirm.status === 'delivered' ? 'Teslim edildi ✅' : 'Yola çıktınız 🛵',
        message: `Sipariş #${confirm.order.orderNumber}`,
      })
      setConfirm(null)
      await load()
    } catch (e) {
      notifications.show({ color: 'red', title: 'Güncellenemedi', message: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const logout = async () => {
    if (loc.sharing) await loc.stop()
    await fetch('/api/couriers/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
    void refresh()
    onLogout()
  }

  const VehicleIcon = courier.vehicle === 'car' ? IconCar : IconMotorbike

  return (
    <Stack gap="md" maw={720} mx="auto">
      {/* Kurye başlığı */}
      <Paper p="md" bg="forest.8" style={{ backgroundImage: 'radial-gradient(circle at 90% 10%, rgba(143,209,79,.3), transparent 50%)' }}>
        <Group justify="space-between" wrap="nowrap">
          <Group wrap="nowrap" gap="sm">
            <ThemeIcon size={52} radius="xl" color="lime">
              <VehicleIcon size={30} color="#1f7f39" />
            </ThemeIcon>
            <div>
              <Text fw={900} c="white" fz="lg" lh={1.2}>
                {courier.name}
              </Text>
              <Text fz="sm" c="rgba(255,255,255,.75)">
                {courier.vehicle === 'car' ? 'Araba / Kamyonet' : 'Motor'}
                {courier.plate ? ` • ${courier.plate}` : ''}
              </Text>
            </div>
          </Group>
          <Button variant="subtle" color="gray" c="rgba(255,255,255,.85)" leftSection={<IconLogout size={18} />} onClick={logout} px="xs">
            Çıkış
          </Button>
        </Group>
      </Paper>

      {/* Konum paylaşımı */}
      <Paper p="lg" withBorder style={{ borderColor: loc.sharing ? '#8fd14f' : 'var(--km-border)', background: loc.sharing ? '#f4fbe9' : '#fff' }}>
        <Group justify="space-between" wrap="nowrap" align="center">
          <div>
            <Group gap={8}>
              <IconNavigation size={22} color={loc.sharing ? '#2f9e44' : '#5c7066'} />
              <Text fw={900} fz="lg" c="forest.8">
                Konum Paylaşımı
              </Text>
            </Group>
            <Text fz="sm" c="dimmed" mt={2}>
              {loc.sharing
                ? loc.lastSent
                  ? `Açık • son gönderim ${timeTR(loc.lastSent)}`
                  : 'Açık • konum bekleniyor…'
                : 'Kapalı • müşteriler sizi haritada göremez'}
            </Text>
          </div>
          <Switch
            size="xl"
            color="forest"
            checked={loc.sharing}
            onChange={(e) => (e.currentTarget.checked ? loc.start() : void loc.stop())}
            onLabel="AÇIK"
            offLabel="KAPALI"
            aria-label="Konum paylaşımı"
          />
        </Group>
        {loc.error && (
          <Alert color="orange" mt="sm" radius="md" icon={<IconAlertCircle size={18} />}>
            {loc.error}
          </Alert>
        )}
      </Paper>

      {/* Siparişler */}
      <Group justify="space-between" mt="xs">
        <Title order={2} fz="xl" c="forest.8">
          Aktif siparişlerim {orders && orders.length > 0 && <Badge color="lime" c="forest.9" ml={4}>{orders.length}</Badge>}
        </Title>
        <Button variant="subtle" size="xs" leftSection={<IconRefresh size={16} />} onClick={() => void load()}>
          {updatedAt ? timeTR(updatedAt) : 'Yenile'}
        </Button>
      </Group>

      {loadError && (
        <Alert color="red" radius="md">
          Siparişler yüklenemedi. Bağlantınızı kontrol edin; liste otomatik yenilenecek.
        </Alert>
      )}

      {orders === null ? (
        <Center py="xl">
          <Loader color="forest" />
        </Center>
      ) : orders.length === 0 ? (
        <Paper p="xl" withBorder ta="center">
          <Text fz={48}>☕</Text>
          <Text fw={800} c="forest.8">
            Şu an size atanmış sipariş yok
          </Text>
          <Text fz="sm" c="dimmed">
            Yeni sipariş atandığında burada görünecek (her 20 saniyede yenilenir).
          </Text>
        </Paper>
      ) : (
        orders.map((o) => <OrderCard key={o.id} order={o} onAction={(status) => setConfirm({ order: o, status })} onSaved={load} />)
      )}

      <Modal
        opened={confirm !== null}
        onClose={() => !busy && setConfirm(null)}
        centered
        radius="lg"
        title={<Text fw={900}>{confirm?.status === 'delivered' ? 'Teslim ettiniz mi?' : 'Yola çıkıyor musunuz?'}</Text>}
      >
        {confirm && (
          <Stack>
            <Text>
              <b>#{confirm.order.orderNumber}</b> — {confirm.order.customerName}
              <br />
              {confirm.status === 'delivered'
                ? `Ürünleri teslim edip ${formatTL(confirm.order.finalTotal ?? confirm.order.total)} tahsil ettiğinizi onaylıyor musunuz?`
                : 'Müşteriye siparişinin yola çıktığı bildirilecek.'}
            </Text>
            <Group grow>
              <Button variant="default" onClick={() => setConfirm(null)} disabled={busy} size="md">
                Vazgeç
              </Button>
              <Button color={confirm.status === 'delivered' ? 'forest' : 'lime'} c={confirm.status === 'delivered' ? undefined : 'forest.9'} loading={busy} onClick={doUpdate} size="md">
                Evet, onayla
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  )
}

type AdjustRow = { id: string; deliveredQty: number | null; removed: boolean }
const rowsOf = (o: Order): AdjustRow[] => (o.items ?? []).map((i) => ({ id: String(i.id), deliveredQty: i.deliveredQty ?? null, removed: Boolean(i.removed) }))
const unitLabel = (u: string) => UNITS[u as Unit]?.label ?? u

// Kapıda düzenle: tartılı ürünlerin gerçek miktarı ve müşterinin almadığı / olmayan ürünler
function DoorAdjust({ order, onSaved }: { order: Order; onSaved: () => Promise<void> | void }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<AdjustRow[]>(() => rowsOf(order))
  const [saving, setSaving] = useState(false)
  const items = order.items ?? []
  const patch = (id: string, p: Partial<AdjustRow>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const preview = computeFinalTotal(
    items.map((i) => {
      const r = rows.find((x) => x.id === String(i.id))
      return { quantity: i.quantity, unitPrice: i.unitPrice, deliveredQty: r?.deliveredQty, removed: r?.removed }
    }),
    order.discount ?? 0,
    order.deliveryFee ?? 0,
  ).total

  const toggle = () => {
    if (!open) setRows(rowsOf(order))
    setOpen((v) => !v)
  }

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/orders/courier-adjust', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, items: rows }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(j?.error || 'Kaydedilemedi')
      notifications.show({ color: 'forest', title: 'Kaydedildi', message: `Tahsil edilecek: ${formatTL(j.finalTotal)}` })
      setOpen(false)
      await onSaved()
    } catch (e) {
      notifications.show({ color: 'red', title: 'Kaydedilemedi', message: (e as Error).message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box mt="sm">
      <Button variant="light" color="gray" size="sm" fullWidth leftSection={<IconAdjustments size={18} />} onClick={toggle}>
        Kapıda düzenle
      </Button>
      <Collapse in={open}>
        <Stack gap={8} mt="sm">
          {items.map((i) => {
            const r = rows.find((x) => x.id === String(i.id))
            if (!r) return null
            const isKg = i.unit === 'kg'
            return (
              <Group key={r.id} wrap="nowrap" gap="xs" p={8} style={{ background: r.removed ? '#fff1f1' : '#f7faf8', borderRadius: 10 }}>
                <Box style={{ flex: 1, minWidth: 0 }}>
                  <Text fw={700} fz="sm" lineClamp={1} td={r.removed ? 'line-through' : undefined}>
                    {i.name} {i.isWeighed && <Badge size="xs" color="yellow" variant="light">tartılı</Badge>}
                  </Text>
                  <Text fz="xs" c="dimmed">
                    Sipariş: {i.quantity.toLocaleString('tr-TR')} {unitLabel(i.unit)}
                  </Text>
                </Box>
                <NumberInput
                  w={110}
                  size="sm"
                  min={0}
                  step={isKg ? 0.05 : 1}
                  decimalScale={isKg ? 3 : 0}
                  decimalSeparator=","
                  allowNegative={false}
                  placeholder={String(i.quantity).replace('.', ',')}
                  rightSection={<Text fz={11} c="dimmed">{unitLabel(i.unit)}</Text>}
                  rightSectionWidth={40}
                  disabled={r.removed}
                  value={r.deliveredQty ?? ''}
                  onChange={(v) => patch(r.id, { deliveredQty: v === '' || v == null ? null : Number(v) })}
                  aria-label={`${i.name} gerçek miktar`}
                />
                <Button size="sm" px={10} color="red" variant={r.removed ? 'filled' : 'default'} onClick={() => patch(r.id, { removed: !r.removed })}>
                  Almadı/Yok
                </Button>
              </Group>
            )
          })}
          <Group justify="space-between" mt={4}>
            <Text fw={800}>Yeni tutar: {formatTL(preview)}</Text>
            <Button color="forest" loading={saving} onClick={save}>
              Kaydet
            </Button>
          </Group>
        </Stack>
      </Collapse>
    </Box>
  )
}

const slotText = (o: Order) => {
  if (o.deliveryType !== 'scheduled' || !o.slotLabel) return null
  const [, m, d] = (o.slotDate ?? '').slice(0, 10).split('-')
  return `${d && m ? `${d}.${m} ` : ''}${o.slotLabel.replace('-', '–')}`
}

function OrderCard({ order: o, onAction, onSaved }: { order: Order; onAction: (s: 'on_the_way' | 'delivered') => void; onSaved: () => Promise<void> | void }) {
  const tel = (o.phone ?? '').replace(/[^\d+]/g, '')
  const mapsUrl =
    o.lat != null && o.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.neighborhood}, Osmaniye`)}`
  const PayIcon = o.paymentMethod === 'card_on_delivery' ? IconCreditCard : IconCash
  const amount = o.finalTotal ?? o.total
  const slot = slotText(o)
  const change = o.paymentMethod === 'cash' && o.cashChangeFor ? o.cashChangeFor : null

  return (
    <Paper p="md" withBorder radius="lg" style={{ borderColor: o.status === 'on_the_way' ? '#8fd14f' : 'var(--km-border)' }}>
      <Group justify="space-between" wrap="nowrap" mb="xs">
        <Text fw={900} c="forest.8">
          #{o.orderNumber}
        </Text>
        <Group gap={6}>
          {o.deliveryVehicle === 'car' && (
            <Badge color="gray" variant="light" leftSection={<IconCar size={12} />}>
              Araç
            </Badge>
          )}
          <StatusBadge status={o.status} />
        </Group>
      </Group>

      <Text fw={800} fz="lg">
        {o.customerName}
      </Text>
      {tel && (
        <Anchor href={`tel:${tel}`} fw={700} c="forest.7" display="inline-flex" style={{ alignItems: 'center', gap: 6 }}>
          <IconPhone size={16} /> {o.phone}
        </Anchor>
      )}

      <Box mt="sm" p="sm" bg="#f7faf8" style={{ borderRadius: 12 }}>
        <Group gap={6} wrap="nowrap" align="flex-start">
          <IconMapPin size={18} color="#269a45" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <Text fw={800} fz="sm" c="forest.8">
              {o.neighborhood} Mah.
            </Text>
            <Text fz="sm">{o.address}</Text>
            {o.directions && (
              <Text fz="xs" c="dimmed" mt={2}>
                Tarif: {o.directions}
              </Text>
            )}
          </div>
        </Group>
        <Anchor href={mapsUrl} target="_blank" rel="noopener noreferrer" fz="sm" fw={700} c="forest.7" mt={6} display="inline-flex" style={{ alignItems: 'center', gap: 4 }}>
          <IconRoute size={16} /> Haritada aç{o.lat != null ? ' (konum pini)' : ''}
        </Anchor>
      </Box>

      <Group gap={6} mt="sm">
        {slot && (
          <Badge size="lg" color="blue" variant="light" leftSection={<IconCalendarTime size={14} />}>
            Randevu {slot}
          </Badge>
        )}
        <Badge size="lg" color="grape" variant="light">
          Yoksa: {SUBSTITUTION_PREFS[(o.substitutionPref ?? 'call') as SubstitutionPref]}
        </Badge>
        {o.contactless && (
          <Badge size="lg" color="orange" variant="filled" leftSection={<IconHandOff size={14} />}>
            Temassız
          </Badge>
        )}
        {o.dontRingBell && (
          <Badge size="lg" color="red" variant="filled" leftSection={<IconBellOff size={14} />}>
            Zili çalmayın
          </Badge>
        )}
      </Group>

      {o.note && (
        <Text fz="sm" mt="xs" c="orange.8">
          📝 {o.note}
        </Text>
      )}

      <Group mt="sm" gap="xs" wrap="nowrap" p="sm" style={{ background: '#fff8e6', borderRadius: 12 }}>
        <PayIcon size={22} color="#b06d00" style={{ flexShrink: 0 }} />
        <div>
          <Text fw={900} c="#7a4b00">
            Tahsil edilecek: {formatTL(amount)}
            {amount !== o.total && (
              <Text span fz="xs" fw={500} c="#8a6a2a" td="line-through" ml={6}>
                {formatTL(o.total)}
              </Text>
            )}
          </Text>
          <Text fz="xs" c="#8a6a2a">
            {PAYMENT_METHODS[o.paymentMethod as PaymentMethod] ?? o.paymentMethod} • {o.items?.length ?? 0} kalem ürün
          </Text>
          {change && (
            <Text fz="sm" fw={800} c="#7a4b00">
              💵 {formatTL(change)} üstü getir{change > amount ? ` → para üstü ${formatTL(change - amount)}` : ''}
            </Text>
          )}
        </div>
      </Group>

      <DoorAdjust order={o} onSaved={onSaved} />

      <Group grow mt="md">
        {o.status !== 'on_the_way' && (
          <Button size="md" color="lime" c="forest.9" leftSection={<IconMotorbike size={20} />} onClick={() => onAction('on_the_way')}>
            Yola Çıktım
          </Button>
        )}
        <Button size="md" color="forest" leftSection={<IconCircleCheck size={20} />} onClick={() => onAction('delivered')}>
          Teslim Ettim
        </Button>
      </Group>
    </Paper>
  )
}
