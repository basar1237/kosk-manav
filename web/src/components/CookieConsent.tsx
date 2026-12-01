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
          p="sm"
          withBorder
          className="km-consent"
          style={{ borderColor: 'var(--km-border)' }}
        >
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <IconCookie size={20} color="#269a45" style={{ flexShrink: 0, marginTop: 1 }} />
            <Text fz="xs" c="dark.6" lh={1.45}>
              Zorunlu çerezler kullanıyoruz; izin verirsen analitik ve pazarlama çerezleriyle deneyimini iyileştiririz.{' '}
              <Anchor component={Link} href={POLICY_HREF} c="forest.7" fz="xs">
                Çerez Politikası
              </Anchor>
            </Text>
          </Group>
          <Group gap="xs" mt="xs" wrap="nowrap">
            <UnstyledButton onClick={openConsentPreferences} fz="xs" fw={600} c="dimmed" px={6} style={{ textDecoration: 'underline', flexShrink: 0 }}>
              Tercihler
            </UnstyledButton>
            {/* KVKK çerez rehberi: Reddet, Kabul Et kadar belirgin olmalı */}
            <Button size="xs" color="forest" onClick={() => decide({ analytics: false, marketing: false })} style={{ flex: 1 }}>
              Reddet
            </Button>
            <Button size="xs" color="forest" onClick={() => decide({ analytics: true, marketing: true })} style={{ flex: 1 }}>
              Kabul Et
            </Button>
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
