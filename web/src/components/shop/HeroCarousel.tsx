'use client'

import { Carousel } from '@mantine/carousel'
import { Badge, Button, Stack, Text, Title } from '@mantine/core'
import Autoplay from 'embla-carousel-autoplay'
import Link from 'next/link'
import { useRef } from 'react'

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

export function BannerSlide({ b, compact = false }: { b: BannerData; compact?: boolean }) {
  const color = b.image ? '#fff' : (b.textColor ?? '#fff')
  return (
    <div
      className="km-hero-slide"
      style={{
        background: b.image
          ? `linear-gradient(10deg, rgba(10,30,18,.62) 0%, rgba(10,30,18,.15) 55%, rgba(0,0,0,0) 100%), url(${b.image}) center/cover`
          : `radial-gradient(circle at 85% 50%, rgba(255,255,255,.18), transparent 45%), ${b.bgColor ?? '#3f8a44'}`,
        color,
        minHeight: compact ? 170 : undefined,
        padding: compact ? '24px 28px' : undefined,
      }}
    >
      <Stack gap={compact ? 6 : 12} maw={560} style={{ zIndex: 1 }}>
        {b.sponsor && (
          <Badge variant="white" color="dark" size="xs">
            Reklam • {b.sponsor}
          </Badge>
        )}
        <Title order={compact ? 3 : 1} fz={compact ? { base: 20, sm: 26 } : { base: 30, sm: 50 }} lh={1.1} c={color}>
          {b.title}
        </Title>
        {b.subtitle && (
          <Text fz={compact ? 'sm' : { base: 'sm', sm: 'lg' }} c={color} opacity={0.9}>
            {b.subtitle}
          </Text>
        )}
        {b.link && (
          <div>
            <Button
              component={Link}
              href={b.link}
              size={compact ? 'sm' : 'lg'}
              mt={compact ? 4 : 8}
              color="forest"
            >
              {b.ctaLabel ?? 'İncele'}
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
  const autoplay = useRef(Autoplay({ delay: 5000, stopOnInteraction: false }))
  if (!banners.length) return null
  return (
    <Carousel
      withIndicators
      emblaOptions={{ loop: true }}
      plugins={[autoplay.current]}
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
