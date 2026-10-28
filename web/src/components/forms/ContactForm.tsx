'use client'

import { Button, Paper, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { IconSend } from '@tabler/icons-react'
import { useState } from 'react'

export function ContactForm() {
  const [sending, setSending] = useState(false)
  const form = useForm({
    initialValues: { name: '', phone: '', email: '', subject: '', message: '' },
    validate: {
      name: (v) => (v.trim().length >= 3 ? null : 'Adınızı girin'),
      phone: (v) => (v.replace(/\D/g, '').length >= 10 ? null : 'Geçerli bir telefon girin'),
      email: (v) => (!v || /^\S+@\S+\.\S+$/.test(v) ? null : 'Geçerli bir e-posta girin'),
      message: (v) => (v.trim().length >= 10 ? null : 'Mesajınız en az 10 karakter olmalı'),
    },
  })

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
        }),
      })
      if (!res.ok) throw new Error()
      form.reset()
      notifications.show({ color: 'forest', title: 'Mesajınız bize ulaştı 🙌', message: 'En kısa sürede size dönüş yapacağız.' })
    } catch {
      notifications.show({ color: 'red', title: 'Gönderilemedi', message: 'Lütfen tekrar deneyin ya da bizi telefonla arayın.' })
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
