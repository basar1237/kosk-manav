import { Badge, Box, Group, SimpleGrid, Stack, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, Title } from '@mantine/core'
import { IconCalendarMonth, IconCash, IconChevronRight, IconMapPin, IconMotorbike, IconRefresh, IconTruck } from '@tabler/icons-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd, pageMetadata, productJsonLd } from '@/components/seo/site'
import { FavoriteButton } from '@/components/shop/FavoriteButton'
import { QtyControl } from '@/components/shop/ProductCard'
import { ProductImage } from '@/components/shop/ProductImage'
import { SectionHeader } from '@/components/shop/ProductGrid'
import { ProductRail } from '@/components/shop/ProductRail'
import { getProducts, getSiteSettings, mediaUrl, toCard } from '@/lib/data'
import { MONTHS, UNITS } from '@/shared/constants'
import { formatTL, isInSeason } from '@/shared/pricing'

type Props = { params: Promise<{ slug: string }> }

const findProduct = async (slug: string) => (await getProducts({ where: { slug: { equals: slug } }, limit: 1 }))[0]

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await findProduct((await params).slug)
  if (!p) return { title: 'Ürün bulunamadı', robots: { index: false } }
  const price = `${formatTL(p.price)}/${UNITS[p.unit].label}`
  return pageMetadata({
    title: `${p.name} Fiyatı ${price} — Osmaniye`,
    description: p.description
      ? `${p.name} ${price}. ${p.description}`
      : `Taze ${p.name} ${price}. Osmaniye Merkez'e aynı gün kurye ile kapına; kapıda nakit veya kartla öde.`,
    path: `/urun/${p.slug ?? p.id}`,
    // Paylaşımda büyük (orijinal) görsel; yoksa sitenin varsayılan OG görseli
    image: mediaUrl(p.images?.[0]),
    imageAlt: p.name,
  })
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const p = await findProduct(slug)
  if (!p) notFound()
  const card = toCard(p)
  const settings = await getSiteSettings()
  const categoryId = typeof p.category === 'object' ? p.category.id : p.category
  const related = (await getProducts({ where: { category: { equals: categoryId }, id: { not_equals: p.id } }, limit: 14 })).map(toCard)
  const unit = UNITS[p.unit].label
  const discount = card.compareAtPrice ? Math.round((1 - card.price / card.compareAtPrice) * 100) : 0
  const cat = typeof p.category === 'object' ? p.category : null
  const path = `/urun/${p.slug ?? p.id}`
  const inSeason = p.isSeasonal && isInSeason(p.seasonMonths)
  const eta = settings.avgDeliveryMinutes ?? 40

  const delivery = [
    { i: IconMotorbike, t: `${Math.max(eta - 10, 15)}–${eta} dk teslimat`, d: `${formatTL(settings.freeDeliveryThreshold ?? 750)} üzeri ücretsiz` },
    { i: IconTruck, t: 'Büyük siparişe araç', d: `${settings.carWeightThresholdKg ?? 25} kg ve üzeri` },
    { i: IconCash, t: 'Kapıda ödeme', d: 'Nakit veya kart' },
    { i: IconRefresh, t: 'Kapıda kontrol', d: 'Beğenmezsen kuryeye iade et' },
  ]

  return (
    <div className="km-container km-section">
      <JsonLd data={productJsonLd(p, { image: mediaUrl(p.images?.[0]), categoryName: card.categoryName, settings })} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Ana Sayfa', path: '/' },
          { name: 'Ürünler', path: '/urunler' },
          ...(cat?.slug ? [{ name: cat.name, path: `/kategori/${cat.slug}` }] : []),
          { name: p.name, path },
        ])}
      />
      <nav aria-label="Konum" className="km-crumbs">
        <Link href="/">Ana Sayfa</Link>
        <IconChevronRight size={14} />
        {cat?.slug && (
          <>
            <Link href={`/kategori/${cat.slug}`}>{cat.name}</Link>
            <IconChevronRight size={14} />
          </>
        )}
        <span aria-current="page">{p.name}</span>
      </nav>

      <div className="km-pdp">
        <div className="km-pdp-media" style={{ ['--tile' as string]: card.categoryColor ?? '#edfaf0' }}>
          <ProductImage src={card.image} alt={p.name} emoji={card.emoji} emojiClassName="km-pcard-emoji" loading="eager" />
          {discount > 0 && <span className="km-pdp-flag">%{discount} indirim</span>}
          {!card.inStock && <div className="km-pcard-out">Tükendi</div>}
        </div>

        <Stack gap="md" className="km-pdp-info">
          {(p.badge || inSeason || p.origin) && (
            <Group gap={6}>
              {p.badge && (
                <Badge color="forest" variant="light" radius="sm">
                  {p.badge}
                </Badge>
              )}
              {inSeason && (
                <Badge color="lime" c="forest.9" radius="sm">
                  Tam mevsiminde
                </Badge>
              )}
              {p.origin && (
                <Badge color="gray" variant="light" radius="sm" leftSection={<IconMapPin size={12} />}>
                  {p.origin}
                </Badge>
              )}
            </Group>
          )}
          <Title order={1} fz={{ base: 26, sm: 34 }} lh={1.15} c="dark.9" style={{ letterSpacing: -0.5 }}>
            {p.name}
          </Title>

          <div className="km-pdp-price">
            <Group align="baseline" gap="sm" wrap="wrap">
              <Text fz={{ base: 30, sm: 36 }} fw={900} c={discount > 0 ? '#d9480f' : 'dark.9'} style={{ letterSpacing: -0.6 }}>
                {formatTL(p.price)}
              </Text>
              <Text c="dimmed" fw={600}>
                / {unit}
              </Text>
              {card.compareAtPrice && (
                <Text c="dimmed" td="line-through" fz="lg">
                  {formatTL(card.compareAtPrice)}
                </Text>
              )}
            </Group>
            {card.approxNote && (
              <Text fz="sm" c="dimmed" mt={2}>
                {card.approxNote}
              </Text>
            )}
            <Group mt="md" gap="sm" wrap="nowrap" className="km-pdp-add">
              <Box style={{ flex: 1, maxWidth: 360 }}>
                <QtyControl product={card} size="lg" />
              </Box>
              <FavoriteButton productId={card.id} name={p.name} variant="detail" />
            </Group>
          </div>

          {card.bulkTiers.length > 0 && (
            <div className="km-panel" style={{ padding: 16 }}>
              <Text fw={800} mb={6}>
                🚚 Toplu alım fiyatları
              </Text>
              <Table fz="sm" verticalSpacing={6} withRowBorders>
                <TableThead>
                  <TableTr>
                    <TableTh>Miktar</TableTh>
                    <TableTh ta="right">Birim fiyat</TableTh>
                  </TableTr>
                </TableThead>
                <TableTbody>
                  <TableTr>
                    <TableTd>1 {unit} ve üzeri</TableTd>
                    <TableTd ta="right">{formatTL(p.price)}</TableTd>
                  </TableTr>
                  {[...card.bulkTiers]
                    .sort((a, b) => a.minQty - b.minQty)
                    .map((t) => (
                      <TableTr key={t.minQty}>
                        <TableTd>
                          {t.minQty} {unit} ve üzeri
                        </TableTd>
                        <TableTd ta="right" fw={800} c="green.8">
                          {formatTL(t.unitPrice)}
                        </TableTd>
                      </TableTr>
                    ))}
                </TableTbody>
              </Table>
              <Text fz="xs" c="dimmed" mt={6}>
                Sepette miktar arttıkça fiyat otomatik düşer.
              </Text>
            </div>
          )}

          {p.description && (
            <div>
              <Text fw={800} mb={4}>
                Ürün hakkında
              </Text>
              <Text c="dark.6" lh={1.6}>
                {p.description}
              </Text>
            </div>
          )}

          {p.isSeasonal && (p.seasonMonths?.length ?? 0) > 0 && (
            <Group gap={8} wrap="nowrap" align="flex-start">
              <IconCalendarMonth size={18} color="var(--km-green-deep)" style={{ flexShrink: 0, marginTop: 2 }} />
              <Text fz="sm" c="dark.6">
                <b>Mevsimi:</b> {(p.seasonMonths ?? []).map((m) => MONTHS[Number(m) - 1]).join(', ')}
              </Text>
            </Group>
          )}

          <SimpleGrid cols={2} spacing={10}>
            {delivery.map((x) => (
              <div key={x.t} className="km-pdp-perk">
                <x.i size={20} stroke={1.9} />
                <div>
                  <b>{x.t}</b>
                  <small>{x.d}</small>
                </div>
              </div>
            ))}
          </SimpleGrid>
        </Stack>
      </div>

      {related.length > 0 && (
        <section className="km-section" style={{ marginTop: 16 }}>
          <SectionHeader title="Bunlar da ilgini çekebilir" href={cat?.slug ? `/kategori/${cat.slug}` : '/urunler'} />
          <ProductRail products={related} />
        </section>
      )}

      {/* Mobil: fiyat + sepete ekle her zaman elinin altında */}
      <div className="km-sticky-cta">
        <div style={{ flexShrink: 0 }}>
          <Text fw={900} fz={19} lh={1.1} c={discount > 0 ? '#d9480f' : 'dark.9'}>
            {formatTL(p.price)}
          </Text>
          <Text fz={12} c="dimmed">
            / {unit}
          </Text>
        </div>
        <Box style={{ flex: 1 }}>
          <QtyControl product={card} size="md" compact />
        </Box>
      </div>
      <div className="km-sticky-space" aria-hidden />
    </div>
  )
}
