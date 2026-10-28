'use client'

import { Alert, Anchor, Button, Checkbox, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { IconAlertCircle, IconUserPlus } from '@tabler/icons-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'

export function RegisterForm({ next }: { next: string }) {
  const { customer, loading, register } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const form = useForm({
    initialValues: { name: '', phone: '', email: '', password: '', kvkk: false, marketingConsent: false },
    validate: {
      name: (v) => (v.trim().length >= 3 ? null : 'Ad soyad girin'),
      phone: (v) => (v.replace(/\D/g, '').length >= 10 ? null : 'Geçerli bir telefon girin (05xx...)'),
      email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Geçerli bir e-posta girin'),
      password: (v) => (v.length >= 6 ? null : 'Şifre en az 6 karakter olmalı'),
      kvkk: (v) => (v ? null : 'Devam etmek için KVKK metnini onaylamalısınız'),
    },
  })

  useEffect(() => {
    if (!loading && customer) router.replace(next)
  }, [loading, customer, next, router])

  const onSubmit = form.onSubmit(async (v) => {
    setSubmitting(true)
    setError(null)
    const res = await register({
      name: v.name.trim(),
      phone: v.phone.trim(),
      email: v.email.trim().toLowerCase(),
      password: v.password,
      marketingConsent: v.marketingConsent,
    })
    setSubmitting(false)
    if (res.error) setError(res.error)
    else router.replace(next)
  })

  return (
    <Paper p={{ base: 'lg', sm: 36 }} withBorder shadow="sm" maw={520} mx="auto" w="100%">
      <Stack gap={4} mb="lg">
        <Title order={2} c="forest.8" fz={26}>
          Köşk Manav’a üye ol 🥬
        </Title>
        <Text c="dimmed" fz="sm">
          Adreslerini kaydet, siparişlerini takip et, sana özel indirimlerden yararlan.
        </Text>
      </Stack>

      <form onSubmit={onSubmit}>
        <Stack gap="md">
          {error && (
            <Alert color="red" icon={<IconAlertCircle size={18} />} radius="md">
              {error}
            </Alert>
          )}
          <TextInput label="Ad Soyad" placeholder="Adınız Soyadınız" autoComplete="name" withAsterisk {...form.getInputProps('name')} />
          <TextInput label="Telefon" placeholder="05xx xxx xx xx" type="tel" autoComplete="tel" withAsterisk {...form.getInputProps('phone')} />
          <TextInput label="E-posta" placeholder="ornek@mail.com" type="email" autoComplete="email" withAsterisk {...form.getInputProps('email')} />
          <PasswordInput label="Şifre" placeholder="En az 6 karakter" autoComplete="new-password" withAsterisk {...form.getInputProps('password')} />
          <Checkbox
            color="forest"
            label={
              <Text fz="sm" component="span">
                <Anchor component={Link} href="/sayfa/gizlilik" target="_blank" c="forest.7" fw={700} fz="sm">
                  KVKK Aydınlatma Metni
                </Anchor>
                ’ni okudum, kişisel verilerimin işlenmesini kabul ediyorum.
              </Text>
            }
            {...form.getInputProps('kvkk', { type: 'checkbox' })}
          />
          <Checkbox
            color="forest"
            label="Kampanya ve indirimlerden SMS / e-posta ile haberdar olmak istiyorum."
            {...form.getInputProps('marketingConsent', { type: 'checkbox' })}
          />
          <Button type="submit" size="md" loading={submitting} leftSection={<IconUserPlus size={18} />} fullWidth mt="xs">
            Üye Ol
          </Button>
        </Stack>
      </form>

      <Text ta="center" fz="sm" mt="lg">
        Zaten üye misin?{' '}
        <Anchor component={Link} href={next !== '/hesabim' ? `/giris?next=${encodeURIComponent(next)}` : '/giris'} fw={700} c="forest.7">
          Giriş yap
        </Anchor>
      </Text>
    </Paper>
  )
}
