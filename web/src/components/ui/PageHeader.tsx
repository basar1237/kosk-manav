import { Anchor, Box, Breadcrumbs, Text, Title } from '@mantine/core'

import { LinkAnchor } from './links'

// Hazır başlık fotoğrafları: public/images/headers/<anahtar>.jpg (atıflar src/data/header-credits.json)
export type HeaderImage = 'urunler' | 'hakkimizda' | 'iletisim' | 'kampanya' | 'mevsim' | 'toplu' | 'kurye' | 'giris'

// Alt sayfalar için ortak başlık: sağda fotoğraf, solda açık yeşil zemin üstünde başlık
export function PageHeader({
  title,
  subtitle,
  crumbs = [],
  image = 'urunler',
}: {
  title: string
  subtitle?: string
  crumbs?: { label: string; href?: string }[]
  image?: HeaderImage | string
}) {
  const src = image.includes('/') ? image : `/images/headers/${image}.jpg`
  return (
    <div className="km-container" style={{ paddingTop: 16 }}>
      <Box
        py={{ base: 22, sm: 36 }}
        px={{ base: 18, sm: 36 }}
        style={{
          borderRadius: 24,
          border: '1px solid var(--km-border)',
          overflow: 'hidden',
          background: `linear-gradient(90deg, rgba(237,250,240,.98) 0%, rgba(237,250,240,.93) 38%, rgba(237,250,240,.35) 70%, rgba(237,250,240,0) 100%), url("${src}") right center / cover`,
        }}
      >
        <Breadcrumbs separator="›" mb={6} styles={{ separator: { color: '#5ccb74' } }}>
          <LinkAnchor href="/" c="forest.7" fz="sm">
            Ana Sayfa
          </LinkAnchor>
          {crumbs.map((c) =>
            c.href ? (
              <LinkAnchor key={c.label} href={c.href} c="forest.7" fz="sm">
                {c.label}
              </LinkAnchor>
            ) : (
              <Anchor key={c.label} c="dark.4" fz="sm" underline="never" component="span">
                {c.label}
              </Anchor>
            ),
          )}
        </Breadcrumbs>
        <Title order={1} fz={{ base: 24, sm: 34 }} c="dark.9" maw={620} style={{ letterSpacing: -0.5 }}>
          {title}
        </Title>
        {subtitle && (
          <Text c="dark.5" mt={4} maw={520} fz={{ base: 'sm', sm: 'md' }}>
            {subtitle}
          </Text>
        )}
      </Box>
    </div>
  )
}
