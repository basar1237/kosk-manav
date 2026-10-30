'use client'

import { Button, Paper, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { IconSend } from '@tabler/icons-react'
import { useState } from 'react'

// Zaman damgası yalnızca state başlangıcında ve gönderimde okunur (render çıktısını etkilemez)
const nowMs = () => Date.now()

export function ContactForm() {
  const [sending, setSending] = useState(false)
  const form = useForm({
    initialValues: { name: '', phone: '', email: '', subject: '', message: '', website: '' },
    validate: {
      name: (v) => (v.trim().length >= 3 ? null : 'Adınızı girin'),
      phone: (v) => (v.replace(/\D/g, '').length >= 10 ? null : 'Geçerli bir telefon girin'),
      email: (v) => (!v || /^\S+@\S+\.\S+$/.test(v) ? null : 'Geçerli bir e-posta girin'),
      message: (v) => (v.trim().length >= 10 ? null : 'Mesajınız en az 10 karakter olmalı'),
    },
  })

  // Formun açıldığı an — çok hızlı (bot) gönderimleri ayırt etmek için sunucuya geçen süre gönderilir
  const [startedAt, setStartedAt] = useState(nowMs)

  const onSubmit = form.onSubmit(async (v) => {
    setSending(true)
    try {
      const res = await fetch('/api/contact-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: v.name.trim(),
          phone: v.phone.trim(),
          email: v.email.trim() || undefined,
          subject: v.subject.trim() || undefined,
          message: v.message.trim(),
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
      notifications.show({ color: 'forest', title: 'Mesajınız bize ulaştı 🙌', message: 'En kısa sürede size dönüş yapacağız.' })
    } catch (e) {
      const message = (e instanceof Error && e.message) || 'Lütfen tekrar deneyin ya da bizi telefonla arayın.'
      notifications.show({ color: 'red', title: 'Gönderilemedi', message })
    } finally {
      setSending(false)
    }
  })

  return (
    <Paper p={{ base: 'lg', sm: 32 }} withBorder>
      <Title order={2} fz={22} c="forest.8">
        Bize yazın
      </Title>
      <Text c="dimmed" fz="sm" mb="lg">
        Soru, öneri, şikâyet… Hepsini okuyoruz.
      </Text>
      <form onSubmit={onSubmit}>
        <Stack gap="sm">
          {/* Bal küpü (honeypot): insanlar görmez, botlar doldurur. Doluysa sunucu reddeder. */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="contact-website">Bu alanı boş bırakın</label>
            <input
              id="contact-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.values.website}
              onChange={(e) => form.setFieldValue('website', e.currentTarget.value)}
            />
          </div>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput label="Ad Soyad" withAsterisk {...form.getInputProps('name')} />
            <TextInput label="Telefon" type="tel" placeholder="05xx xxx xx xx" withAsterisk {...form.getInputProps('phone')} />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput label="E-posta" type="email" {...form.getInputProps('email')} />
            <TextInput label="Konu" placeholder="Örn. sipariş, öneri" {...form.getInputProps('subject')} />
          </SimpleGrid>
          <Textarea label="Mesajınız" autosize minRows={4} withAsterisk {...form.getInputProps('message')} />
          <Button type="submit" loading={sending} leftSection={<IconSend size={18} />} size="md" mt="xs" w={{ base: '100%', sm: 'auto' }}>
            Gönder
          </Button>
        </Stack>
      </form>
    </Paper>
  )
}
