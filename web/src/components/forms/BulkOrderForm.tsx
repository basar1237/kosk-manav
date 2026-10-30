'use client'

import { Button, Paper, SegmentedControl, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { IconCircleCheck, IconSend } from '@tabler/icons-react'
import { useState } from 'react'

type Frequency = 'once' | 'weekly' | 'daily'

// Zaman damgası yalnızca state başlangıcında ve gönderimde okunur (render çıktısını etkilemez)
const nowMs = () => Date.now()

export function BulkOrderForm() {
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const form = useForm({
    initialValues: { businessName: '', contactName: '', phone: '', email: '', address: '', frequency: 'weekly' as Frequency, items: '', website: '' },
    validate: {
      businessName: (v) => (v.trim().length >= 2 ? null : 'İşletme / kurum adını girin'),
      contactName: (v) => (v.trim().length >= 3 ? null : 'Yetkili adını girin'),
      phone: (v) => (v.replace(/\D/g, '').length >= 10 ? null : 'Geçerli bir telefon girin'),
      email: (v) => (!v || /^\S+@\S+\.\S+$/.test(v) ? null : 'Geçerli bir e-posta girin'),
      items: (v) => (v.trim().length >= 5 ? null : 'İstediğiniz ürünleri ve miktarları yazın'),
    },
  })

  // Formun açıldığı an — çok hızlı (bot) gönderimleri ayırt etmek için sunucuya geçen süre gönderilir
  const [startedAt, setStartedAt] = useState(nowMs)

  const onSubmit = form.onSubmit(async (v) => {
    setSending(true)
    try {
      const res = await fetch('/api/bulk-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: v.businessName.trim(),
          contactName: v.contactName.trim(),
          phone: v.phone.trim(),
          email: v.email.trim() || undefined,
          address: v.address.trim() || undefined,
          frequency: v.frequency,
          items: v.items.trim(),
          website: v.website,
          fillMs: nowMs() - startedAt,
        }),
      })
      if (!res.ok) {
        // Sınır aşımı (429) veya spam reddi gibi durumlarda sunucunun mesajını göster
        const j = (await res.json().catch(() => null)) as { error?: string; errors?: { message?: string }[] } | null
        throw new Error(j?.error ?? j?.errors?.[0]?.message ?? '')
      }
      form.reset()
      setStartedAt(nowMs())
      setDone(true)
      notifications.show({ color: 'forest', title: 'Talebiniz alındı 🚚', message: 'Fiyat teklifimizle kısa sürede sizi arayacağız.' })
    } catch (e) {
      const message = (e instanceof Error && e.message) || 'Lütfen tekrar deneyin ya da bizi telefonla arayın.'
      notifications.show({ color: 'red', title: 'Gönderilemedi', message })
    } finally {
      setSending(false)
    }
  })

  if (done) {
    return (
      <Paper p={{ base: 'lg', sm: 40 }} withBorder ta="center">
        <IconCircleCheck size={64} color="#2f9e44" />
        <Title order={2} fz={24} c="forest.8" mt="sm">
          Teşekkürler, talebiniz bize ulaştı!
        </Title>
        <Text c="dimmed" mt={6} maw={420} mx="auto">
          Ekibimiz ihtiyaçlarınızı inceleyip kasa-çuval fiyatlarıyla size özel teklif hazırlayacak ve en kısa sürede arayacak.
        </Text>
        <Button variant="light" mt="lg" onClick={() => setDone(false)}>
          Yeni talep oluştur
        </Button>
      </Paper>
    )
  }

  return (
    <Paper p={{ base: 'lg', sm: 32 }} withBorder>
      <Title order={2} fz={22} c="forest.8">
        Teklif formu
      </Title>
      <Text c="dimmed" fz="sm" mb="lg">
        Formu doldurun, size özel kasa-çuval fiyatıyla dönelim.
      </Text>
      <form onSubmit={onSubmit}>
        <Stack gap="sm">
          {/* Bal küpü (honeypot): insanlar görmez, botlar doldurur. Doluysa sunucu reddeder. */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="bulk-website">Bu alanı boş bırakın</label>
            <input
              id="bulk-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.values.website}
              onChange={(e) => form.setFieldValue('website', e.currentTarget.value)}
            />
          </div>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput label="İşletme / kurum adı" placeholder="Örn. Lezzet Lokantası" withAsterisk {...form.getInputProps('businessName')} />
            <TextInput label="Yetkili" placeholder="Ad Soyad" withAsterisk {...form.getInputProps('contactName')} />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput label="Telefon" type="tel" placeholder="05xx xxx xx xx" withAsterisk {...form.getInputProps('phone')} />
            <TextInput label="E-posta" type="email" {...form.getInputProps('email')} />
          </SimpleGrid>
          <Textarea label="Teslimat adresi" autosize minRows={2} placeholder="Mahalle, sokak, no" {...form.getInputProps('address')} />
          <div>
            <Text fz="sm" fw={500} mb={6}>
              Ne sıklıkla?
            </Text>
            <SegmentedControl
              fullWidth
              radius="xl"
              color="forest"
              data={[
                { value: 'once', label: 'Tek seferlik' },
                { value: 'weekly', label: 'Haftalık' },
                { value: 'daily', label: 'Günlük' },
              ]}
              {...form.getInputProps('frequency')}
            />
          </div>
          <Textarea
            label="İstenen ürünler ve miktarlar"
            placeholder={'Örn.\n10 kasa domates\n5 çuval patates\n3 kasa limon'}
            autosize
            minRows={5}
            withAsterisk
            {...form.getInputProps('items')}
          />
          <Button type="submit" loading={sending} leftSection={<IconSend size={18} />} size="md" mt="xs" w={{ base: '100%', sm: 'auto' }}>
            Teklif İste
          </Button>
        </Stack>
      </form>
    </Paper>
  )
}
