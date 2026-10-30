'use client'

import { Carousel } from '@mantine/carousel'
import { Badge, Button, Stack, Text, Title } from '@mantine/core'
import Autoplay from 'embla-carousel-autoplay'
import Link from 'next/link'
import { useState } from 'react'

export type BannerData = {
  id: number
  title: string
  subtitle: string | null
  emoji: string | null
  image: string | null
  link: string | null
  ctaLabel: string | null
  bgColor: string | null
  textColor: string | null
  sponsor: string | null
}

// CMS'teki arka plan rengi doygun/koyu ise fotoğraf üstü renk tonu olarak kullanılır; açık renklerde marka yeşili
const tintOf = (hex: string | null) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '')
  if (!m) return '#2fb552'
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum < 0.72 ? `#${m[1]}` : '#2fb552'
}

export function BannerSlide({ b, compact = false }: { b: BannerData; compact?: boolean }) {
  const tint = tintOf(b.bgColor)
  const color = b.image ? '#fff' : (b.textColor ?? '#fff')
  const background = b.image
    ? compact
      ? `linear-gradient(90deg, ${tint}f5 0%, ${tint}cc 42%, ${tint}00 88%), url(${b.image}) center/cover`
      : `linear-gradient(90deg, rgba(23,97,44,.88) 0%, rgba(47,181,82,.55) 38%, rgba(0,0,0,0) 72%), url(${b.image}) center/cover`
    : `radial-gradient(circle at 85% 50%, rgba(255,255,255,.22), transparent 45%), ${b.bgColor ?? '#2fb552'}`

  return (
    <div className={compact ? 'km-hero-slide km-hero-compact' : 'km-hero-slide'} style={{ background, color }}>
      <Stack gap={compact ? 6 : 12} maw={compact ? 300 : 560} style={{ zIndex: 1 }}>
        {b.sponsor && (
          <Badge variant="white" color="dark" size="xs">
            Reklam • {b.sponsor}
          </Badge>
        )}
        {!compact && <span className="km-hero-pill">⚡ Osmaniye Merkez’e hızlı teslimat</span>}
        <Title order={compact ? 3 : 1} fz={compact ? { base: 20, sm: 23 } : { base: 32, sm: 52 }} lh={1.05} c={color} style={{ textShadow: '0 2px 12px rgba(0,0,0,.18)' }}>
          {b.title}
        </Title>
        {b.subtitle && (
          <Text fz={compact ? 'sm' : { base: 'sm', sm: 'lg' }} c={color} fw={600} opacity={0.95}>
            {b.subtitle}
          </Text>
        )}
        {b.link && (
          <div>
            <Button
              component={Link}
              href={b.link}
              size={compact ? 'xs' : 'lg'}
              mt={compact ? 2 : 8}
              variant="white"
              color={compact ? 'dark' : 'forest'}
              radius="xl"
              fw={800}
            >
              {b.ctaLabel ?? 'İncele'} →
            </Button>
          </div>
        )}
      </Stack>
      {!b.image && b.emoji && (
        <span className="km-hero-emoji" style={compact ? { fontSize: 72 } : undefined} aria-hidden>
          {b.emoji}
        </span>
      )}
    </div>
  )
}

export function HeroCarousel({ banners }: { banners: BannerData[] }) {
  // Eklenti bir kez oluşturulur (her render'da yeni örnek Embla'yı yeniden başlatmasın)
  const [autoplay] = useState(() => Autoplay({ delay: 5000, stopOnInteraction: false }))
  if (!banners.length) return null
  return (
    <Carousel
      withIndicators
      emblaOptions={{ loop: true }}
      plugins={[autoplay]}
      slideGap="md"
      styles={{ indicator: { background: '#fff', width: 10, height: 10 }, controls: { padding: '0 12px' } }}
    >
      {banners.map((b) => (
        <Carousel.Slide key={b.id}>
          <BannerSlide b={b} />
        </Carousel.Slide>
      ))}
    </Carousel>
  )
}
