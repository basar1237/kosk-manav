'use client'

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Grid,
  Group,
  Loader,
  NumberInput,
  Paper,
  Radio,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { IconArrowRight, IconBolt, IconCalendarTime, IconCash, IconClock, IconCreditCard, IconLock, IconMapPin, IconUser, IconWallet } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import { LocationPicker } from '@/components/map/LocationPicker'
import type { LatLng } from '@/components/map/PinPicker'
import { OrderSummary } from '@/components/shop/OrderSummary'
import { LinkAnchor, LinkButton } from '@/components/ui/links'
import { saveLastOrder } from '@/lib/lastOrder'
import { trackEvent } from '@/lib/track'
import { useHydrated } from '@/lib/useHydrated'
import { useQuote } from '@/lib/useQuote'
import { SUBSTITUTION_PREFS, type DeliveryType, type PaymentMethod, type SubstitutionPref } from '@/shared/constants'
import { formatTL } from '@/shared/pricing'
import type { AvailableSlot } from '@/shared/schedule'
import { useCart } from '@/store/cart'

type Values = {
  customerName: string
  phone: string
  email: string
  neighborhood: string
  address: string
  directions: string
  note: string
  paymentMethod: PaymentMethod
  cashChangeFor: number | string
  substitutionPref: SubstitutionPref
  deliveryType: DeliveryType
  slotDate: string
  slotLabel: string
  contactless: boolean
  dontRingBell: boolean
  contractAccepted: boolean
}

type SlotInfo = { openNow: boolean; etaMinutes: number; slots: AvailableSlot[] }

const ACTIVE_BORDER = '#269a45'
const dayText = (s: Pick<AvailableSlot, 'day' | 'date'>) =>
  `${s.day === 'today' ? 'Bugün' : 'Yarın'} · ${new Date(`${s.date}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`

function StepHead({ n, icon: Icon, title, note }: { n: number; icon: typeof IconUser; title: string; note?: string }) {
  return (
    <div className="km-stephead">
      <span className="km-stephead-num">{n}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3>{title}</h3>
        {note && <small>{note}</small>}
      </div>
      <Icon size={22} color="#9aa89f" stroke={1.7} />
    </div>
  )
}

// Doğrulama hatasında ilk hatalı alana kaydır (mobilde onay düğmesi altta sabit olduğundan alan görünmeyebilir)
const scrollToFirstError = () =>
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"], .mantine-InputWrapper-error, .mantine-Checkbox-error')
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus({ preventScroll: true })
  })

export function CheckoutForm({ neighborhoods, acceptingOrders }: { neighborhoods: string[]; acceptingOrders: boolean }) {
  const router = useRouter()
  const mounted = useHydrated()
  const { items, couponCode, forceCar, clear, setCoupon } = useCart()
  const { customer } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pin, setPin] = useState<LatLng | null>(null)
  const [slotInfo, setSlotInfo] = useState<SlotInfo | null>(null)
  const [day, setDay] = useState<string | null>(null)

  const form = useForm<Values>({
    initialValues: {
      customerName: '',
      phone: '',
      email: '',
      neighborhood: '',
      address: '',
      directions: '',
      note: '',
      paymentMethod: 'cash',
      cashChangeFor: '',
      substitutionPref: 'call',
      deliveryType: 'now',
      slotDate: '',
      slotLabel: '',
      contactless: false,
      dontRingBell: false,
      contractAccepted: false,
    },
    validate: {
      customerName: (v) => (v.trim().length < 2 ? 'Ad soyad girin' : null),
      phone: (v) => (v.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '').length !== 10 ? 'Geçerli cep telefonu girin' : null),
      neighborhood: (v) => (!v ? 'Mahalle seçin' : null),
      address: (v) => (v.trim().length < 10 ? 'Açık adresi detaylı yazın (sokak, no, daire)' : null),
      email: (v) => (v && !/^\S+@\S+\.\S+$/.test(v) ? 'Geçersiz e-posta' : null),
      slotLabel: (v, values) => (values.deliveryType === 'scheduled' && !v ? 'Teslimat saati seçin' : null),
      contractAccepted: (v) => (v ? null : 'Devam etmek için onaylayın'),
    },
  })
  const { quote, couponError } = useQuote({ phone: form.values.phone })

  const loadSlots = () =>
    fetch('/api/orders/slots', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: SlotInfo | null) => j && setSlotInfo(j))
      .catch(() => {})

  useEffect(() => {
    void loadSlots()
  }, [])

  // Sepetten geçersiz bir kupon kalmışsa siparişi engellemesin: kaldır ve bilgi ver
  // (not render sırasında yerel state'e yazılır, kuponun sepetten silinmesi effect'te — dış store)
  const [couponNote, setCouponNote] = useState<string | null>(null)
  const staleCouponNote = couponCode && couponError ? `${couponCode} kuponu kaldırıldı: ${couponError}` : null
  if (staleCouponNote && couponNote !== staleCouponNote) setCouponNote(staleCouponNote)
  useEffect(() => {
    if (staleCouponNote) setCoupon('')
  }, [staleCouponNote, setCoupon])

  // Üye ise bilgileri doldur
  useEffect(() => {
    if (!customer) return
    const addr = customer.addresses?.[0]
    form.setValues((v) => ({
      ...v,
      customerName: v.customerName || customer.name,
      phone: v.phone || customer.phone || '',
      email: v.email || customer.email,
      ...(addr && !v.address ? { neighborhood: addr.neighborhood, address: addr.address, directions: addr.directions ?? '' } : {}),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer])

  useEffect(() => {
    if (mounted && items.length) trackEvent('begin_checkout', { value: quote.total })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted])

  // Kapalıyken veya araçla teslimatta "Hemen" seçilemez → randevuluya geç
  const isCar = quote.vehicle === 'car'
  const closed = slotInfo ? !slotInfo.openNow : false
  const nowDisabled = isCar || closed
  useEffect(() => {
    if (nowDisabled && form.values.deliveryType === 'now') form.setFieldValue('deliveryType', 'scheduled')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowDisabled])

  if (!mounted) return <Box h={400} />
  if (!items.length) {
    return (
      <Stack align="center" py={80}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/headers/giris.jpg" alt="" width={180} height={180} style={{ borderRadius: '50%', objectFit: 'cover' }} />
        <Title order={3}>Sepetin boş</Title>
        <LinkButton href="/urunler">Ürünlere göz at</LinkButton>
      </Stack>
    )
  }

  const submit = form.onSubmit(async (values) => {
    setSubmitting(true)
    setError(null)
    form.clearErrors()
    const scheduled = values.deliveryType === 'scheduled'
    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          cashChangeFor: values.paymentMethod === 'cash' && Number(values.cashChangeFor) > 0 ? Number(values.cashChangeFor) : null,
          slotDate: scheduled ? values.slotDate : undefined,
          slotLabel: scheduled ? values.slotLabel : undefined,
          lat: pin?.lat ?? null,
          lng: pin?.lng ?? null,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          couponCode,
          forceCar,
          source: 'web',
        }),
      })
      const j = await res.json()
      if (!res.ok) {
        if (j.fieldErrors?.couponCode) {
          // Kupon artık geçersiz → kaldır, kullanıcı yeni tutarla tekrar onaylasın
          setCoupon('')
          setError(`${j.fieldErrors.couponCode} — kupon kaldırıldı, yeni tutarı kontrol edip tekrar onaylayın.`)
          return
        }
        if (j.fieldErrors) form.setErrors(j.fieldErrors)
        if (j.fieldErrors?.deliveryType) void loadSlots()
        setError(j.error ?? 'Sipariş oluşturulamadı')
        return
      }
      trackEvent('purchase', { value: j.total, transaction_id: j.orderNumber })
      saveLastOrder(j.trackingCode)
      clear()
      router.push(`/siparis-takip/${j.trackingCode}?yeni=1`)
    } catch {
      setError('Bağlantı hatası, lütfen tekrar deneyin.')
    } finally {
      setSubmitting(false)
    }
  }, scrollToFirstError)

  const addresses = customer?.addresses ?? []
  const slots = slotInfo?.slots ?? []
  const days = slots.filter((s, i) => slots.findIndex((x) => x.date === s.date) === i)
  const activeDay = day ?? days[0]?.date ?? null
  const daySlots = slots.filter((s) => s.date === activeDay)
  const slotError = form.errors.slotLabel ?? form.errors.deliveryType
  const isCash = form.values.paymentMethod === 'cash'

  return (
    // noValidate: tarayıcının kendi "Lütfen bu alanı doldurun" balonu yapışık başlığın altında kalıyordu;
    // doğrulamayı Mantine yapar (alanın altında açıklamalı hata + ilk hatalı alana kaydırma)
    <form onSubmit={submit} noValidate>
      <Grid gutter="xl">
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack gap="lg">
            {!customer && (
              <Alert color="lime" variant="light">
                Üye olmadan sipariş verebilirsiniz. <LinkAnchor href="/giris?next=/odeme" fw={700}>Giriş yap</LinkAnchor> — adreslerin kayıtlı kalsın, siparişlerini takip et.
              </Alert>
            )}
            <Paper p={{ base: 'md', sm: 'lg' }} withBorder className="km-panel">
              <StepHead n={1} icon={IconUser} title="İletişim bilgileri" note="Kurye sana bu numaradan ulaşır" />
              <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <TextInput label="Ad Soyad" required {...form.getInputProps('customerName')} />
                <TextInput label="Cep telefonu" placeholder="05xx xxx xx xx" required {...form.getInputProps('phone')} />
              </SimpleGrid>
              <TextInput mt="sm" label="E-posta (sipariş özeti için, isteğe bağlı)" {...form.getInputProps('email')} />
            </Paper>

            <Paper p={{ base: 'md', sm: 'lg' }} withBorder className="km-panel">
              <StepHead n={2} icon={IconMapPin} title="Teslimat adresi" note="Sadece Osmaniye Merkez" />
              {addresses.length > 0 && (
                <Group gap="xs" mb="sm">
                  {addresses.map((a) => (
                    <Button
                      key={a.id ?? a.title}
                      size="xs"
                      variant={form.values.address === a.address ? 'filled' : 'light'}
                      onClick={() => form.setValues({ neighborhood: a.neighborhood, address: a.address, directions: a.directions ?? '' })}
                    >
                      {a.title}
                    </Button>
                  ))}
                </Group>
              )}
              <Select label="Mahalle" placeholder="Mahalle seçin" data={neighborhoods} searchable required {...form.getInputProps('neighborhood')} nothingFoundMessage="Bu mahalleye henüz teslimat yok" />
              <Textarea mt="sm" label="Açık adres" placeholder="Cadde/sokak, bina no, kat, daire" autosize minRows={2} required {...form.getInputProps('address')} />
              <TextInput mt="sm" label="Adres tarifi (isteğe bağlı)" placeholder="Örn. eczanenin üstü, mavi kapı" {...form.getInputProps('directions')} />
              <Box mt="md">
                <LocationPicker value={pin} onChange={setPin} />
              </Box>
            </Paper>

            <Paper p={{ base: 'md', sm: 'lg' }} withBorder className="km-panel">
              <StepHead n={3} icon={IconClock} title="Teslimat zamanı" />
              <Radio.Group value={form.values.deliveryType} onChange={(v) => form.setFieldValue('deliveryType', v as DeliveryType)}>
                <SimpleGrid cols={2}>
                  {[
                    { value: 'now', icon: IconBolt, t: 'Hemen', d: `~${slotInfo?.etaMinutes ?? 40} dk`, disabled: nowDisabled },
                    { value: 'scheduled', icon: IconCalendarTime, t: 'Randevulu', d: 'Gün ve saat seç', disabled: false },
                  ].map((o) => (
                    <Radio.Card
                      key={o.value}
                      value={o.value}
                      disabled={o.disabled}
                      p="sm"
                      radius="lg"
                      style={{ borderWidth: 2, borderColor: form.values.deliveryType === o.value ? ACTIVE_BORDER : undefined, opacity: o.disabled ? 0.5 : 1 }}
                    >
                      <Group wrap="nowrap" gap="sm">
                        <o.icon size={24} color={ACTIVE_BORDER} />
                        <div>
                          <Text fw={800}>{o.t}</Text>
                          <Text fz="xs" c="dimmed">
                            {o.d}
                          </Text>
                        </div>
                      </Group>
                    </Radio.Card>
                  ))}
                </SimpleGrid>
              </Radio.Group>
              {nowDisabled && (
                <Text fz="xs" c="orange.8" mt={6}>
                  {closed ? 'Şu an kapalıyız, randevulu seçin' : 'Araçla teslimat randevuludur, saat seçin'}
                </Text>
              )}

              {form.values.deliveryType === 'scheduled' && (
                <Stack gap="xs" mt="md">
                  {!slotInfo ? (
                    <Loader size="sm" color="forest" />
                  ) : (
                    <>
                      <Chip.Group multiple={false} value={activeDay ?? ''} onChange={(v) => setDay(v as string)}>
                        <Group gap="xs">
                          {days.map((d) => (
                            <Chip key={d.date} value={d.date} color="forest" variant="light" radius="md">
                              {dayText(d)}
                            </Chip>
                          ))}
                        </Group>
                      </Chip.Group>
                      {daySlots.length === 0 ? (
                        <Text fz="sm" c="dimmed">
                          Bu gün için boş saat kalmadı.
                        </Text>
                      ) : (
                        <Chip.Group
                          multiple={false}
                          value={form.values.slotDate === activeDay ? form.values.slotLabel : ''}
                          onChange={(v) => {
                            form.setValues({ slotDate: activeDay ?? '', slotLabel: v as string })
                            form.clearFieldError('slotLabel')
                            form.clearFieldError('deliveryType')
                          }}
                        >
                          <Group gap="xs">
                            {daySlots.map((s) => (
                              <Chip key={s.label} value={s.label} disabled={s.remaining <= 0} color="forest" radius="md">
                                {s.label.replace('-', '–')}
                                {s.remaining <= 0 ? ' · Dolu' : ''}
                              </Chip>
                            ))}
                          </Group>
                        </Chip.Group>
                      )}
                    </>
                  )}
                </Stack>
              )}
              {slotError && (
                <Text fz="xs" c="red" mt={6}>
                  {slotError}
                </Text>
              )}

              <Group mt="md" gap="lg">
                <Checkbox color="forest" label="Temassız teslimat" {...form.getInputProps('contactless', { type: 'checkbox' })} />
                <Checkbox color="forest" label="Zili çalmayın" {...form.getInputProps('dontRingBell', { type: 'checkbox' })} />
              </Group>
            </Paper>

            <Paper p={{ base: 'md', sm: 'lg' }} withBorder className="km-panel">
              <StepHead n={4} icon={IconWallet} title="Ödeme ve tercihler" note="Ödeme teslimatta alınır" />
              <Radio.Group {...form.getInputProps('paymentMethod')}>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  {[
                    { value: 'cash', icon: IconCash, t: 'Kapıda Nakit', d: 'Teslimatta nakit ödeyin' },
                    { value: 'card_on_delivery', icon: IconCreditCard, t: 'Kapıda Kredi Kartı', d: 'Kurye POS cihazı getirir' },
                  ].map((o) => (
                    <Radio.Card key={o.value} value={o.value} p="md" radius="lg" style={{ borderWidth: 2, borderColor: form.values.paymentMethod === o.value ? ACTIVE_BORDER : undefined }}>
                      <Group wrap="nowrap">
                        <Radio.Indicator color="forest" />
                        <o.icon size={28} color={ACTIVE_BORDER} />
                        <div>
                          <Text fw={800}>{o.t}</Text>
                          <Text fz="xs" c="dimmed">
                            {o.d}
                          </Text>
                        </div>
                      </Group>
                    </Radio.Card>
                  ))}
                </SimpleGrid>
              </Radio.Group>
              {isCash && (
                <NumberInput
                  mt="sm"
                  maw={280}
                  label="Kaç TL'nin üstünü getirelim?"
                  placeholder="Örn. 1000 (isteğe bağlı)"
                  suffix=" ₺"
                  min={0}
                  allowNegative={false}
                  thousandSeparator="."
                  decimalSeparator=","
                  {...form.getInputProps('cashChangeFor')}
                />
              )}
              <Text fz="xs" c="dimmed" mt="sm">
                <IconLock size={12} /> Online kart bilgisi alınmaz; ödemeyi ürünleri teslim alırken yaparsınız.
              </Text>

              <Text fw={700} fz="sm" mt="lg" mb={6}>
                Bir ürün yoksa?
              </Text>
              <Radio.Group value={form.values.substitutionPref} onChange={(v) => form.setFieldValue('substitutionPref', v as SubstitutionPref)}>
                <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="xs">
                  {(Object.entries(SUBSTITUTION_PREFS) as [SubstitutionPref, string][]).map(([value, label]) => (
                    <Radio.Card key={value} value={value} px="sm" py={8} radius="md" style={{ borderWidth: 2, borderColor: form.values.substitutionPref === value ? ACTIVE_BORDER : undefined }}>
                      <Group wrap="nowrap" gap={8}>
                        <Radio.Indicator color="forest" size="xs" />
                        <Text fz="sm" fw={600}>
                          {label}
                        </Text>
                      </Group>
                    </Radio.Card>
                  ))}
                </SimpleGrid>
              </Radio.Group>

              <Textarea mt="md" label="Sipariş notu (isteğe bağlı)" placeholder="Örn. domatesler salkım olmasın" autosize minRows={2} {...form.getInputProps('note')} />
            </Paper>
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <OrderSummary quote={quote}>
            <Text fz="sm" c="dimmed">
              {items.length} çeşit ürün
            </Text>
            {couponNote && !error && (
              <Alert color="orange" variant="light" p="xs">
                {couponNote}
              </Alert>
            )}
            {error && (
              <Alert color="red" variant="light" p="xs">
                {error}
              </Alert>
            )}
            {!acceptingOrders && (
              <Alert color="orange" variant="light" p="xs">
                Şu an sipariş alamıyoruz.
              </Alert>
            )}
            <Checkbox
              color="forest"
              size="xs"
              label={
                <Text fz={12}>
                  <LinkAnchor href="/sayfa/mesafeli-satis-sozlesmesi" target="_blank" fz={12}>
                    Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi
                  </LinkAnchor>
                  ’ni okudum, kabul ediyorum
                </Text>
              }
              {...form.getInputProps('contractAccepted', { type: 'checkbox' })}
            />
            <Button type="submit" size="lg" fullWidth loading={submitting} disabled={quote.belowMinimum || !acceptingOrders} color="forest" className="km-cta" visibleFrom="md">
              Siparişi onayla
            </Button>
          </OrderSummary>
        </Grid.Col>
      </Grid>

      <div className="km-sticky-cta">
        <div style={{ flexShrink: 0 }}>
          <Text fz={12} c="dimmed" lh={1.1}>
            {items.length} ürün · toplam
          </Text>
          <Text fw={900} fz={19} lh={1.2}>
            {formatTL(quote.total)}
          </Text>
        </div>
        <Button type="submit" size="md" style={{ flex: 1 }} loading={submitting} disabled={quote.belowMinimum || !acceptingOrders} rightSection={<IconArrowRight size={18} />} className="km-cta">
          Siparişi onayla
        </Button>
      </div>
      <div className="km-sticky-space" aria-hidden />
    </form>
  )
}
