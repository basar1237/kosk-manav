'use client'

import { useState } from 'react'

type Props = {
  src: string | null | undefined
  alt: string
  emoji: string | null | undefined
  emojiClassName?: string
  loading?: 'lazy' | 'eager'
}

/** Ürün görseli; görsel yoksa veya yüklenemezse (ör. dosya depoda yok → 404) emoji gösterilir. */
export function ProductImage({ src, alt, emoji, emojiClassName, loading }: Props) {
  // Hangi adresin bozuk olduğu tutulur → ürün (src) değişince kendiliğinden sıfırlanır
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null)

  if (!src || brokenSrc === src) {
    return (
      <span className={emojiClassName} aria-hidden>
        {emoji}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setBrokenSrc(src)}
      // SSR'da hydration'dan önce hata vermiş görselde onError kaçırılır → bağlanınca kontrol et
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setBrokenSrc(src)
      }}
    />
  )
}
