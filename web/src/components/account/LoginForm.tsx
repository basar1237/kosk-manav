'use client'

import { Alert, Anchor, Button, Divider, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import { IconAlertCircle, IconLogin2 } from '@tabler/icons-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAuth } from '@/components/auth/AuthProvider'

export function LoginForm({ next }: { next: string }) {
  const { customer, loading, login } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: {
      email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Geçerli bir e-posta girin'),
      password: (v) => (v.length > 0 ? null : 'Şifrenizi girin'),
    },
  })

  // Zaten giriş yapmışsa doğrudan hedefe
  useEffect(() => {
    if (!loading && customer) router.replace(next)
  }, [loading, customer, next, router])

  const onSubmit = form.onSubmit(async (v) => {
    setSubmitting(true)
    setError(null)
    const res = await login(v.email.trim(), v.password)
    setSubmitting(false)
    if (res.error) setError(res.error)
    else router.replace(next)
  })

  return (
    <Paper p={{ base: 'lg', sm: 36 }} withBorder shadow="sm" maw={460} mx="auto" w="100%">
      <Stack gap={4} mb="lg">
        <Title order={2} c="forest.8" fz={26}>
          Tekrar hoş geldin 👋
        </Title>
        <Text c="dimmed" fz="sm">
          Siparişlerini ve adreslerini görmek için giriş yap.
        </Text>
      </Stack>

      <form onSubmit={onSubmit}>
        <Stack gap="md">
          {error && (
            <Alert color="red" icon={<IconAlertCircle size={18} />} radius="md">
              {error}
            </Alert>
          )}
          <TextInput label="E-posta" placeholder="ornek@mail.com" type="email" autoComplete="email" {...form.getInputProps('email')} />
          <PasswordInput label="Şifre" placeholder="••••••••" autoComplete="current-password" {...form.getInputProps('password')} />
          <Button type="submit" size="md" loading={submitting} leftSection={<IconLogin2 size={18} />} fullWidth mt="xs">
            Giriş Yap
          </Button>
        </Stack>
      </form>

      <Text ta="center" fz="sm" mt="lg">
        Hesabın yok mu?{' '}
        <Anchor component={Link} href={next !== '/hesabim' ? `/kayit?next=${encodeURIComponent(next)}` : '/kayit'} fw={700} c="forest.7">
          Hemen üye ol
        </Anchor>
      </Text>

      <Divider my="lg" color="var(--km-border)" />
      <Text ta="center" fz="xs" c="dimmed">
        <Anchor component={Link} href="/kurye" c="dimmed" fz="xs">
          Kurye misiniz? Kurye girişi →
        </Anchor>
      </Text>
    </Paper>
  )
}
