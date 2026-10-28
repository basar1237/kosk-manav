import { Anchor, Box, Breadcrumbs, Text, Title } from '@mantine/core'

import { LinkAnchor } from './links'

// Alt sayfalar için ortak başlık şeridi (açık, ferah yeşil)
export function PageHeader({ title, subtitle, crumbs = [] }: { title: string; subtitle?: string; crumbs?: { label: string; href?: string }[] }) {
  return (
    <Box py={{ base: 22, sm: 32 }} style={{ background: 'linear-gradient(180deg, #eef8f1 0%, #ffffff 100%)' }}>
      <div className="km-container">
        <Breadcrumbs separator="›" mb={6} styles={{ separator: { color: '#93d1a8' } }}>
          <LinkAnchor href="/" c="forest.6" fz="sm">
            Ana Sayfa
          </LinkAnchor>
          {crumbs.map((c) =>
            c.href ? (
              <LinkAnchor key={c.label} href={c.href} c="forest.6" fz="sm">
                {c.label}
              </LinkAnchor>
            ) : (
              <Anchor key={c.label} c="dimmed" fz="sm" underline="never" component="span">
                {c.label}
              </Anchor>
            ),
          )}
        </Breadcrumbs>
        <Title order={1} fz={{ base: 26, sm: 36 }} c="forest.8">
          {title}
        </Title>
        {subtitle && (
          <Text c="dimmed" mt={4} maw={680}>
            {subtitle}
          </Text>
        )}
      </div>
    </Box>
  )
}
