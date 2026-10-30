'use client'

import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Center,
  Grid,
  Group,
  Loader,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import {
  IconChevronRight,
  IconDiscount2,
  IconEdit,
  IconHeart,
  IconLogout,
  IconMapPin,
  IconPackage,
  IconPlus,
  IconRepeat,
  IconTrash,
  IconUser,
} from '@tabler/icons-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import { cartItemFrom } from '@/components/shop/ProductCard'
import { toCardClient } from '@/lib/productCards'
import type { Customer, Order } from '@/payload-types'
import { formatTL } from '@/shared/pricing'
import { useCart } from '@/store/cart'

import { StatusBadge } from './StatusBadge'

type Address = NonNullable<Customer['addresses']>[number]

const errorOf = async (res: Response, fallback: string) => {
  try {
    const j = await res.json()
    return j?.errors?.[0]?.data?.errors?.[0]?.message || j?.errors?.[0]?.message || fallback
  } catch {
    return fallback
  }
}

const dateTR = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

export function AccountClient({ neighborhoods }: { neighborhoods: string[] }) {
  const { customer, loading, refresh, logout } = useAuth()
  const router = useRouter()

  // Giriş yoksa girişe yönlendir
  useEffect(() => {
    if (!loading && !customer) router.replace('/giris?next=/hesabim')
  }, [loading, customer, router])

  if (loading || !customer) {
    return (
      <Center py={80}>
        <Loader color="forest" />
      </Center>
    )
  }

  const onLogout = async () => {
    await logout()
    router.replace('/')
  }

  return (
    <Grid gutter={{ base: 'md', md: 'xl' }}>
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Stack gap="md">
          <ProfileCard customer={customer} onSaved={refresh} />
          {(customer.discountPercent ?? 0) > 0 && (
            <Paper p="lg" style={{ background: 'linear-gradient(120deg, #edfaf0, #f4fbe9)', borderColor: '#8fd14f' }} withBorder>
              <Group wrap="nowrap" align="flex-start">
                <ThemeIcon size={46} radius="md" color="lime">
                  <IconDiscount2 size={26} color="#1f7f39" />
                </ThemeIcon>
                <div>
                  <Text fw={900} fz="lg" c="forest.8">
                    Size özel %{customer.discountPercent} indirim
                  </Text>
                  <Text fz="sm" c="dimmed">
                    Sepetinizde otomatik uygulanır. Kampanyalar birleşmez; en avantajlısı geçerli olur.
                  </Text>
                </div>
              </Group>
            </Paper>
          )}
          <Button component={Link} href="/favorilerim" variant="light" color="forest" leftSection={<IconHeart size={18} />}>
            Favorilerim
          </Button>
          <Button variant="light" color="red" leftSection={<IconLogout size={18} />} onClick={onLogout}>
            Çıkış Yap
          </Button>
        </Stack>
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Stack gap="md">
          <AddressesCard customer={customer} neighborhoods={neighborhoods} onSaved={refresh} />
          <OrdersCard />
        </Stack>
      </Grid.Col>
    </Grid>
  )
}

function SectionTitle({ icon: Icon, title, right }: { icon: typeof IconUser; title: string; right?: React.ReactNode }) {
  return (
    <Group justify="space-between" mb="md" wrap="nowrap">
      <Group gap="sm" wrap="nowrap">
        <ThemeIcon size={38} radius="md" color="lime" variant="light">
          <Icon size={20} color="#269a45" />
        </ThemeIcon>
        <Title order={3} fz="lg" c="forest.8">
          {title}
        </Title>
      </Group>
      {right}
    </Group>
  )
}

function ProfileCard({ customer, onSaved }: { customer: Customer; onSaved: () => Promise<void> }) {
  const [saving, setSaving] = useState(false)
  const form = useForm({
    initialValues: { name: customer.name ?? '', phone: customer.phone ?? '' },
    validate: {
      name: (v) => (v.trim().length >= 3 ? null : 'Ad soyad girin'),
      phone: (v) => (v.replace(/\D/g, '').length >= 10 ? null : 'Geçerli bir telefon girin'),
    },
  })

  const onSubmit = form.onSubmit(async (v) => {
    setSaving(true)
    const res = await fetch(`/api/customers/${customer.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: v.name.trim(), phone: v.phone.trim() }),
    })
    setSaving(false)
    if (!res.ok) {
      notifications.show({ color: 'red', title: 'Kaydedilemedi', message: await errorOf(res, 'Lütfen tekrar deneyin') })
      return
    }
    await onSaved()
    notifications.show({ color: 'forest', title: 'Bilgileriniz güncellendi', message: 'Profiliniz kaydedildi.' })
  })

  return (
    <Paper p="lg" withBorder>
      <SectionTitle icon={IconUser} title="Profilim" />
      <form onSubmit={onSubmit}>
        <Stack gap="sm">
          <TextInput label="Ad Soyad" {...form.getInputProps('name')} />
          <TextInput label="Telefon" type="tel" {...form.getInputProps('phone')} />
          <TextInput label="E-posta" value={customer.email} disabled />
          <Button type="submit" loading={saving} disabled={!form.isDirty()} mt={4}>
            Kaydet
          </Button>
        </Stack>
      </form>
    </Paper>
  )
}

function AddressesCard({ customer, neighborhoods, onSaved }: { customer: Customer; neighborhoods: string[]; onSaved: () => Promise<void> }) {
  const addresses = customer.addresses ?? []
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [saving, setSaving] = useState(false)

  const form = useForm({
    initialValues: { title: '', neighborhood: '', address: '', directions: '' },
    validate: {
      title: (v) => (v.trim() ? null : 'Başlık girin (Ev, İş...)'),
      neighborhood: (v) => (v ? null : 'Mahalle seçin'),
      address: (v) => (v.trim().length >= 5 ? null : 'Açık adresi yazın'),
    },
  })

  const open = (idx: number | 'new') => {
    const a = idx === 'new' ? null : addresses[idx]
    form.setValues({ title: a?.title ?? (addresses.length ? '' : 'Ev'), neighborhood: a?.neighborhood ?? '', address: a?.address ?? '', directions: a?.directions ?? '' })
    form.resetDirty()
    form.clearErrors()
    setEditing(idx)
  }

  const save = async (next: Address[], okMessage: string) => {
    setSaving(true)
    const res = await fetch(`/api/customers/${customer.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addresses: next }),
    })
    setSaving(false)
    if (!res.ok) {
      notifications.show({ color: 'red', title: 'Adres kaydedilemedi', message: await errorOf(res, 'Lütfen tekrar deneyin') })
      return false
    }
    await onSaved()
    notifications.show({ color: 'forest', message: okMessage })
    return true
  }

  const onSubmit = form.onSubmit(async (v) => {
    const item: Address = { title: v.title.trim(), neighborhood: v.neighborhood, address: v.address.trim(), directions: v.directions.trim() || null }
    const next = editing === 'new' ? [...addresses, item] : addresses.map((a, i) => (i === editing ? { ...a, ...item } : a))
    if (await save(next, editing === 'new' ? 'Adres eklendi' : 'Adres güncellendi')) setEditing(null)
  })

  const remove = async (idx: number) => {
    if (!window.confirm(`"${addresses[idx].title}" adresini silmek istiyor musunuz?`)) return
    await save(
      addresses.filter((_, i) => i !== idx),
      'Adres silindi',
    )
  }

  // Kayıtlı mahalle listede yoksa (eski kayıt) yine de seçenek olarak göster
  const options = Array.from(new Set([...neighborhoods, ...(form.values.neighborhood ? [form.values.neighborhood] : [])]))

  return (
    <Paper p="lg" withBorder>
      <SectionTitle
        icon={IconMapPin}
        title="Adreslerim"
        right={
          <Button size="xs" variant="light" leftSection={<IconPlus size={16} />} onClick={() => open('new')}>
            Yeni adres
          </Button>
        }
      />
      {addresses.length === 0 ? (
        <Text c="dimmed" fz="sm">
          Henüz kayıtlı adresin yok. Bir adres eklersen siparişte tek tıkla seçebilirsin.
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          {addresses.map((a, i) => (
            <Paper key={a.id ?? i} p="md" radius="md" bg="#f7faf8" withBorder style={{ borderColor: 'var(--km-border)' }}>
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <div style={{ minWidth: 0 }}>
                  <Group gap={6}>
                    <Text fw={800} c="forest.8">
                      {a.title}
                    </Text>
                    <Badge size="sm" color="lime" c="forest.9" variant="light">
                      {a.neighborhood}
                    </Badge>
                  </Group>
                  <Text fz="sm" mt={4}>
                    {a.address}
                  </Text>
                  {a.directions && (
                    <Text fz="xs" c="dimmed" mt={2}>
                      Tarif: {a.directions}
                    </Text>
                  )}
                </div>
                <Group gap={2} wrap="nowrap">
                  <ActionIcon variant="subtle" color="forest" onClick={() => open(i)} aria-label="Düzenle">
                    <IconEdit size={18} />
                  </ActionIcon>
                  <ActionIcon variant="subtle" color="red" onClick={() => remove(i)} aria-label="Sil" disabled={saving}>
                    <IconTrash size={18} />
                  </ActionIcon>
                </Group>
              </Group>
            </Paper>
          ))}
        </SimpleGrid>
      )}

      <Modal opened={editing !== null} onClose={() => setEditing(null)} title={<Text fw={800}>{editing === 'new' ? 'Yeni adres' : 'Adresi düzenle'}</Text>} radius="lg" centered>
        <form onSubmit={onSubmit}>
          <Stack gap="sm">
            <TextInput label="Adres başlığı" placeholder="Ev, İş, Annemler..." withAsterisk {...form.getInputProps('title')} />
            <Select label="Mahalle (Osmaniye Merkez)" placeholder="Mahalle seçin" data={options} searchable withAsterisk nothingFoundMessage="Bu mahalleye henüz teslimat yok" {...form.getInputProps('neighborhood')} />
            <Textarea label="Açık adres" placeholder="Sokak, bina no, daire no" autosize minRows={2} withAsterisk {...form.getInputProps('address')} />
            <TextInput label="Adres tarifi" placeholder="Örn. eczanenin karşısı, mavi kapı" {...form.getInputProps('directions')} />
            <Group justify="flex-end" mt="xs">
              <Button variant="subtle" color="gray" onClick={() => setEditing(null)}>
                Vazgeç
              </Button>
              <Button type="submit" loading={saving}>
                Kaydet
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Paper>
  )
}

function OrdersCard() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState(false)
  const [reordering, setReordering] = useState<Order['id'] | null>(null)
  const addToCart = useCart((s) => s.add)
  const router = useRouter()

  // Siparişteki hâlâ satışta + stokta olan ürünleri aynı miktarla sepete ekler
  const reorder = async (id: Order['id']) => {
    setReordering(id)
    try {
      const res = await fetch(`/api/orders/${id}?depth=1`, { credentials: 'include' })
      if (!res.ok) throw new Error()
      const order = (await res.json()) as Order
      const skipped: string[] = []
      let added = 0
      for (const it of order.items ?? []) {
        const p = it.product
        // Pasif ürünler müşteriye populate edilmez (sadece id gelir)
        if (!p || typeof p !== 'object' || p.active === false || p.inStock === false) {
          skipped.push(it.name)
          continue
        }
        addToCart(cartItemFrom(toCardClient(p)), it.quantity)
        added++
      }
      if (skipped.length) {
        notifications.show({
          color: 'yellow',
          title: added ? 'Bazı ürünler eklenemedi' : 'Ürünler şu an satışta değil',
          message: `${skipped.join(', ')} şu an mevcut değil.`,
          autoClose: 6000,
        })
      }
      if (added) {
        notifications.show({ color: 'forest', message: `${added} ürün sepete eklendi`, autoClose: 1500 })
        router.push('/sepet')
      }
    } catch {
      notifications.show({ color: 'red', message: 'Sipariş yüklenemedi, lütfen tekrar deneyin.' })
    } finally {
      setReordering(null)
    }
  }

  const load = useCallback(
    () =>
      fetch('/api/orders?sort=-createdAt&depth=0&limit=50', { credentials: 'include' })
        .then((res) => {
          if (!res.ok) throw new Error()
          return res.json()
        })
        .then((j) => setOrders(j.docs ?? []))
        .catch(() => {
          setError(true)
          setOrders([])
        }),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  return (
    <Paper p="lg" withBorder>
      <SectionTitle icon={IconPackage} title="Siparişlerim" />
      {orders === null ? (
        <Center py="lg">
          <Loader color="forest" size="sm" />
        </Center>
      ) : error ? (
        <Alert color="red" radius="md">
          Siparişler yüklenemedi. Sayfayı yenileyip tekrar deneyin.
        </Alert>
      ) : orders.length === 0 ? (
        <Stack align="flex-start" gap="sm">
          <Text c="dimmed" fz="sm">
            Henüz siparişin yok. Taze ürünler seni bekliyor!
          </Text>
          <Button component={Link} href="/urunler" variant="light">
            Alışverişe başla
          </Button>
        </Stack>
      ) : (
        <Stack gap="xs">
          {orders.map((o) => (
            <Paper key={o.id} p="md" radius="md" withBorder className="km-card" style={{ flexDirection: 'row', alignItems: 'center', height: 'auto' }}>
              <Group justify="space-between" wrap="nowrap" w="100%" gap="sm">
                <Link href={`/siparis-takip/${o.trackingCode}`} style={{ minWidth: 0, flex: 1, color: 'inherit', textDecoration: 'none' }}>
                  <Group gap="xs">
                    <Text fw={800} c="forest.8">
                      #{o.orderNumber}
                    </Text>
                    <StatusBadge status={o.status} size="sm" />
                  </Group>
                  <Text fz="xs" c="dimmed" mt={2}>
                    {dateTR(o.createdAt)} • {o.items?.length ?? 0} ürün
                  </Text>
                </Link>
                <Stack gap={4} align="flex-end" style={{ flexShrink: 0 }}>
                  <Link href={`/siparis-takip/${o.trackingCode}`} style={{ textDecoration: 'none' }}>
                    <Group gap={2} wrap="nowrap">
                      <Text fw={900} c="forest.8">
                        {formatTL(o.total)}
                      </Text>
                      <IconChevronRight size={18} color="#5c7066" />
                    </Group>
                  </Link>
                  <Button
                    size="compact-xs"
                    variant="light"
                    color="forest"
                    leftSection={<IconRepeat size={14} />}
                    loading={reordering === o.id}
                    onClick={() => reorder(o.id)}
                  >
                    Tekrar sipariş ver
                  </Button>
                </Stack>
              </Group>
            </Paper>
          ))}
        </Stack>
      )}
    </Paper>
  )
}
