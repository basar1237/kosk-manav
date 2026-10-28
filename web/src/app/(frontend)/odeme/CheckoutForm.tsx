'use client'

import { Alert, Box, Button, Grid, Group, Paper, Radio, Select, SimpleGrid, Stack, Text, TextInput, Textarea, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { IconCash, IconCreditCard, IconLock } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'
import { OrderSummary } from '@/components/shop/OrderSummary'
import { LinkAnchor, LinkButton } from '@/components/ui/links'
import { trackEvent } from '@/lib/track'
import { useQuote } from '@/lib/useQuote'
import type { PaymentMethod } from '@/shared/constants'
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
}

export function CheckoutForm({ neighborhoods, acceptingOrders }: { neighborhoods: string[]; acceptingOrders: boolean }) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const { items, couponCode, forceCar, clear } = useCart()
  const { quote } = useQuote()
  const { customer } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<Values>({
    initialValues: { customerName: '', phone: '', email: '', neighborhood: '', address: '', directions: '', note: '', paymentMethod: 'cash' },
    validate: {
      customerName: (v) => (v.trim().length < 3 ? 'Ad soyad girin' : null),
      phone: (v) => (v.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '').length !== 10 ? 'Geçerli cep telefonu girin' : null),
      neighborhood: (v) => (!v ? 'Mahalle seçin' : null),
      address: (v) => (v.trim().length < 10 ? 'Açık adresi detaylı yazın (sokak, no, daire)' : null),
      email: (v) => (v && !/^\S+@\S+\.\S+$/.test(v) ? 'Geçersiz e-posta' : null),
    },
  })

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
    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          couponCode,
          forceCar,
          source: 'web',
        }),
      })
      const j = await res.json()
      if (!res.ok) {
        if (j.fieldErrors) form.setErrors(j.fieldErrors)
        setError(j.error ?? 'Sipariş oluşturulamadı')
        return
      }
      trackEvent('purchase', { value: j.total, transaction_id: j.orderNumber })
      clear()
      router.push(`/siparis-takip/${j.trackingCode}?yeni=1`)
    } catch {
      setError('Bağlantı hatası, lütfen tekrar deneyin.')
    } finally {
      setSubmitting(false)
    }
  })

  const addresses = customer?.addresses ?? []

  return (
    <form onSubmit={submit}>
      <Grid gutter="xl">
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stack gap="lg">
            {!customer && (
              <Alert color="lime" variant="light">
                Üye olmadan sipariş verebilirsiniz. <LinkAnchor href="/giris?next=/odeme" fw={700}>Giriş yap</LinkAnchor> — adreslerin kayıtlı kalsın, siparişlerini takip et.
              </Alert>
            )}
            <Paper p="lg" withBorder>
              <Title order={4} c="forest.8" mb="md">
                1. İletişim bilgileri
              </Title>
              <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <TextInput label="Ad Soyad" required {...form.getInputProps('customerName')} />
                <TextInput label="Cep telefonu" placeholder="05xx xxx xx xx" required {...form.getInputProps('phone')} />
              </SimpleGrid>
              <TextInput mt="sm" label="E-posta (sipariş özeti için, isteğe bağlı)" {...form.getInputProps('email')} />
            </Paper>

            <Paper p="lg" withBorder>
              <Title order={4} c="forest.8" mb="md">
                2. Teslimat adresi <Text span fz="sm" c="dimmed" fw={500}>(sadece Osmaniye Merkez)</Text>
              </Title>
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
            </Paper>

            <Paper p="lg" withBorder>
              <Title order={4} c="forest.8" mb="md">
                3. Ödeme yöntemi
              </Title>
              <Radio.Group {...form.getInputProps('paymentMethod')}>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  {[
                    { value: 'cash', icon: IconCash, t: 'Kapıda Nakit', d: 'Teslimatta nakit ödeyin' },
                    { value: 'card_on_delivery', icon: IconCreditCard, t: 'Kapıda Kredi Kartı', d: 'Kurye POS cihazı getirir' },
                  ].map((o) => (
                    <Radio.Card key={o.value} value={o.value} p="md" radius="lg" style={{ borderWidth: 2, borderColor: form.values.paymentMethod === o.value ? '#57a85b' : undefined }}>
                      <Group wrap="nowrap">
                        <Radio.Indicator color="forest" />
                        <o.icon size={28} color="#57a85b" />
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
              <Text fz="xs" c="dimmed" mt="sm">
                <IconLock size={12} /> Online kart bilgisi alınmaz; ödemeyi ürünleri teslim alırken yaparsınız.
              </Text>
              <Textarea mt="md" label="Sipariş notu (isteğe bağlı)" placeholder="Örn. domatesler salkım olmasın, zili çalmayın" autosize minRows={2} {...form.getInputProps('note')} />
            </Paper>
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <OrderSummary quote={quote}>
            <Text fz="sm" c="dimmed">
              {items.length} çeşit ürün
            </Text>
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
            <Button type="submit" size="lg" fullWidth loading={submitting} disabled={quote.belowMinimum || !acceptingOrders} color="forest">
              Siparişi Onayla
            </Button>
            <Text fz={11} c="dimmed" ta="center">
              Siparişi onaylayarak <LinkAnchor href="/sayfa/mesafeli-satis-sozlesmesi" fz={11}>Mesafeli Satış Sözleşmesi</LinkAnchor>’ni kabul etmiş olursunuz.
            </Text>
          </OrderSummary>
        </Grid.Col>
      </Grid>
    </form>
  )
}
