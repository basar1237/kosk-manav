'use client'

import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Modal,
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
  IconAlertCircle,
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
} from '@tabler/icons-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { StatusBadge } from '@/components/account/StatusBadge'
import { useAuth } from '@/components/auth/AuthProvider'
import type { Courier, Order } from '@/payload-types'
import { PAYMENT_METHODS, type PaymentMethod } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'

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
      if (!res.ok) throw new Error()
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
          <IconMotorbike size={36} color="#2f7d4c" />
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

function useLocationSharing() {
  const [sharing, setSharing] = useState(false)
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

  const start = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('Bu cihaz konum paylaşımını desteklemiyor.')
      return
    }
    setError(null)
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
    setSharing(true)
    try {
      localStorage.setItem(SHARE_KEY, '1')
    } catch {}
  }, [])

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
    let wasOn = false
    try {
      wasOn = localStorage.getItem(SHARE_KEY) === '1'
    } catch {}
    if (wasOn) start()
    return () => stopWatch()
  }, [start])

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

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/orders?where[status][in]=confirmed,preparing,on_the_way&depth=0&sort=createdAt&limit=50', { credentials: 'include' })
      if (!res.ok) throw new Error()
      const j = await res.json()
      setOrders(j.docs ?? [])
      setLoadError(false)
      setUpdatedAt(new Date())
    } catch {
      setLoadError(true)
      setOrders((o) => o ?? [])
    }
  }, [])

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
              <VehicleIcon size={30} color="#2f7d4c" />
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
        orders.map((o) => <OrderCard key={o.id} order={o} onAction={(status) => setConfirm({ order: o, status })} />)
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
                ? `Ürünleri teslim edip ${formatTL(confirm.order.total)} tahsil ettiğinizi onaylıyor musunuz?`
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

function OrderCard({ order: o, onAction }: { order: Order; onAction: (s: 'on_the_way' | 'delivered') => void }) {
  const tel = (o.phone ?? '').replace(/[^\d+]/g, '')
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address}, ${o.neighborhood}, Osmaniye`)}`
  const PayIcon = o.paymentMethod === 'card_on_delivery' ? IconCreditCard : IconCash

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
          <IconMapPin size={18} color="#3f9e62" style={{ flexShrink: 0, marginTop: 2 }} />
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
          <IconRoute size={16} /> Haritada aç
        </Anchor>
      </Box>

      {o.note && (
        <Text fz="sm" mt="xs" c="orange.8">
          📝 {o.note}
        </Text>
      )}

      <Group mt="sm" gap="xs" wrap="nowrap" p="sm" style={{ background: '#fff8e6', borderRadius: 12 }}>
        <PayIcon size={22} color="#b06d00" style={{ flexShrink: 0 }} />
        <div>
          <Text fw={900} c="#7a4b00">
            Kapıda {formatTL(o.total)} tahsil edilecek
          </Text>
          <Text fz="xs" c="#8a6a2a">
            {PAYMENT_METHODS[o.paymentMethod as PaymentMethod] ?? o.paymentMethod} • {o.items?.length ?? 0} kalem ürün
          </Text>
        </div>
      </Group>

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
