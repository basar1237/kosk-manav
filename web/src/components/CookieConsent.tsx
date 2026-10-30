'use client'

import { Anchor, Button, Divider, Group, Modal, Paper, Stack, Switch, Text, UnstyledButton } from '@mantine/core'
import { IconCookie } from '@tabler/icons-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { CONSENT_OPEN_EVENT, openConsentPreferences, readConsent, saveConsent, useConsent } from '@/lib/consent'

const POLICY_HREF = '/sayfa/cerez-politikasi'

const CATEGORIES = [
  { key: 'necessary', title: 'Zorunlu çerezler', desc: 'Sepet, oturum ve güvenlik için gereklidir; kapatılamaz.' },
  { key: 'analytics', title: 'Analitik çerezler', desc: 'Siteyi nasıl kullandığını anonim ölçer (Microsoft Clarity, Google Analytics 4).' },
  { key: 'marketing', title: 'Pazarlama çerezleri', desc: 'Sana uygun kampanyaları göstermemize yardım eder (Meta Pixel).' },
] as const

export function CookieConsent() {
  // Bar yalnızca istemcide, kayıtlı rıza yoksa görünür (SSR/hydration'da consent `undefined`);
  // seçim kaydedilince consent dolar ve bar kendiliğinden kapanır
  const showBar = useConsent() === null
  const [modal, setModal] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)

  useEffect(() => {
    const onOpen = () => {
      const cur = readConsent()
      setAnalytics(cur?.analytics ?? false)
      setMarketing(cur?.marketing ?? false)
      setModal(true)
    }
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen)
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen)
  }, [])

  const decide = (choice: { analytics: boolean; marketing: boolean }) => {
    saveConsent(choice)
    setModal(false)
  }

  return (
    <>
      {showBar && !modal && (
        <Paper
          role="dialog"
          aria-label="Çerez tercihleri"
          shadow="lg"
          radius="lg"
          p="md"
          withBorder
          style={{ position: 'fixed', zIndex: 400, bottom: 12, left: 12, right: 12, maxWidth: 520, borderColor: 'var(--km-border)' }}
        >
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <IconCookie size={22} color="#269a45" style={{ flexShrink: 0, marginTop: 2 }} />
            <Text fz="sm" c="dark.6">
              Sitenin çalışması için zorunlu çerezler kullanıyoruz. İzin verirsen analitik ve pazarlama çerezleriyle deneyimini iyileştiririz.{' '}
              <Anchor component={Link} href={POLICY_HREF} c="forest.7" fz="sm">
                Çerez Politikası
              </Anchor>
            </Text>
          </Group>
          <Group gap="xs" mt="sm" grow>
            <Button size="sm" color="forest" onClick={() => decide({ analytics: false, marketing: false })}>
              Reddet
            </Button>
            <Button size="sm" color="forest" onClick={() => decide({ analytics: true, marketing: true })}>
              Kabul Et
            </Button>
          </Group>
          <Group justify="center" mt={6}>
            <UnstyledButton onClick={openConsentPreferences} fz="xs" c="dimmed" style={{ textDecoration: 'underline' }}>
              Tercihler
            </UnstyledButton>
          </Group>
        </Paper>
      )}

      <Modal opened={modal} onClose={() => setModal(false)} title={<Text fw={800}>Çerez tercihleri</Text>} radius="lg" centered zIndex={500}>
        <Stack gap="md">
          {CATEGORIES.map((c, i) => {
            const checked = c.key === 'necessary' ? true : c.key === 'analytics' ? analytics : marketing
            const onChange = c.key === 'analytics' ? setAnalytics : c.key === 'marketing' ? setMarketing : undefined
            return (
              <div key={c.key}>
                {i > 0 && <Divider mb="md" color="var(--km-border)" />}
                <Group justify="space-between" wrap="nowrap" align="flex-start">
                  <div>
                    <Text fw={700} fz="sm" c="forest.8">
                      {c.title}
                    </Text>
                    <Text fz="xs" c="dimmed">
                      {c.desc}
                    </Text>
                  </div>
                  <Switch
                    color="forest"
                    checked={checked}
                    disabled={!onChange}
                    onChange={(e) => onChange?.(e.currentTarget.checked)}
                    aria-label={c.title}
                  />
                </Group>
              </div>
            )
          })}
          <Anchor component={Link} href={POLICY_HREF} c="forest.7" fz="xs" onClick={() => setModal(false)}>
            Çerez Politikası’nı oku
          </Anchor>
          <Group gap="xs" grow>
            <Button variant="light" color="forest" onClick={() => decide({ analytics, marketing })}>
              Seçimleri kaydet
            </Button>
            <Button color="forest" onClick={() => decide({ analytics: true, marketing: true })}>
              Tümünü kabul et
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

/** Footer'daki "Çerez Tercihleri" bağlantısı — modalı yeniden açar */
export function CookiePreferencesLink() {
  return (
    <UnstyledButton onClick={openConsentPreferences} fz="xs" c="dimmed" style={{ textDecoration: 'underline' }}>
      Çerez Tercihleri
    </UnstyledButton>
  )
}
