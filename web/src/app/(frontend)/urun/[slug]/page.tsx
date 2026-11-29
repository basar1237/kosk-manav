import { Badge, Box, Group, Paper, SimpleGrid, Stack, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, Text, Title } from '@mantine/core'
import { IconCash, IconMapPin, IconMotorbike, IconTruck } from '@tabler/icons-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd, pageMetadata, productJsonLd } from '@/components/seo/site'
import { FavoriteButton } from '@/components/shop/FavoriteButton'
import { QtyControl } from '@/components/shop/ProductCard'
import { ProductImage } from '@/components/shop/ProductImage'
import { ProductGrid, SectionHeader } from '@/components/shop/ProductGrid'
import { LinkAnchor } from '@/components/ui/links'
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
  const related = (await getProducts({ where: { category: { equals: categoryId }, id: { not_equals: p.id } }, limit: 10 })).map(toCard)
  const unit = UNITS[p.unit].label
  const discount = card.compareAtPrice ? Math.round((1 - card.price / card.compareAtPrice) * 100) : 0
  const cat = typeof p.category === 'object' ? p.category : null
  const path = `/urun/${p.slug ?? p.id}`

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
      <Group gap={6} fz="sm" c="dimmed" mb="md">
        <LinkAnchor href="/" c="dimmed" fz="sm">
          Ana Sayfa
        </LinkAnchor>
        ›
        {card.categoryName && typeof p.category === 'object' && (
          <>
            <LinkAnchor href={`/kategori/${p.category.slug}`} c="dimmed" fz="sm">
              {card.categoryName}
            </LinkAnchor>
            ›
          </>
        )}
        <Text fz="sm">{p.name}</Text>
      </Group>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing={{ base: 'lg', md: 48 }}>
        <div className="km-card" style={{ ['--tile' as string]: card.categoryColor ?? '#edfaf0', borderRadius: 28 }}>
          <div className="km-emoji-tile" style={{ fontSize: 180 }}>
            <ProductImage src={card.image} alt={p.name} emoji={card.emoji} />
          </div>
        </div>

        <Stack gap="md">
          <Group gap="xs">
            {p.badge && <Badge color="forest">{p.badge}</Badge>}
            {discount > 0 && <Badge color="red">%{discount} indirim</Badge>}
            {p.isSeasonal && isInSeason(p.seasonMonths) && <Badge color="lime" c="forest.9">Tam mevsiminde</Badge>}
          </Group>
          <Title order={1} c="forest.8" fz={{ base: 28, sm: 38 }}>
            {p.name}
          </Title>
          <Group align="baseline" gap="sm">
            <Text fz={36} fw={900} c="forest.8">
              {formatTL(p.price)}
            </Text>
            <Text c="dimmed">
              / {unit}
              {card.approxNote && ` (${card.approxNote})`}
            </Text>
            {card.compareAtPrice && (
              <Text c="dimmed" td="line-through" fz="lg">
                {formatTL(card.compareAtPrice)}
              </Text>
            )}
          </Group>
          {p.origin && (
            <Group gap={6} c="dimmed" fz="sm">
              <IconMapPin size={16} /> Menşei: {p.origin}
            </Group>
          )}
          <Group maw={420} gap="sm" wrap="nowrap">
            <Box style={{ flex: 1 }}>
              <QtyControl product={card} size="lg" />
            </Box>
            <FavoriteButton productId={card.id} name={p.name} variant="detail" />
          </Group>

          {card.bulkTiers.length > 0 && (
            <Paper p="md" withBorder style={{ borderColor: '#8fd14f', background: '#f4fbe9' }}>
              <Text fw={800} c="forest.8" mb={6}>
                🚚 Toplu alım fiyatları
              </Text>
              <Table fz="sm" verticalSpacing={4}>
                <TableThead>
                  <TableTr>
                    <TableTh>Miktar</TableTh>
                    <TableTh>Birim fiyat</TableTh>
                  </TableTr>
                </TableThead>
                <TableTbody>
                  <TableTr>
                    <TableTd>1 {unit} ve üzeri</TableTd>
                    <TableTd>{formatTL(p.price)}</TableTd>
                  </TableTr>
                  {[...card.bulkTiers]
                    .sort((a, b) => a.minQty - b.minQty)
                    .map((t) => (
                      <TableTr key={t.minQty}>
                        <TableTd>
                          {t.minQty} {unit} ve üzeri
                        </TableTd>
                        <TableTd fw={800} c="green.8">
                          {formatTL(t.unitPrice)}
                        </TableTd>
                      </TableTr>
                    ))}
                </TableTbody>
              </Table>
              <Text fz="xs" c="dimmed" mt={4}>
                Sepette miktar arttıkça fiyat otomatik düşer.
              </Text>
            </Paper>
          )}

          {p.description && <Text c="dark.6">{p.description}</Text>}

          {p.isSeasonal && (p.seasonMonths?.length ?? 0) > 0 && (
            <Text fz="sm" c="dimmed">
              📅 Mevsimi: {(p.seasonMonths ?? []).map((m) => MONTHS[Number(m) - 1]).join(', ')}
            </Text>
          )}

          <SimpleGrid cols={3} spacing="xs">
            {[
              { i: IconMotorbike, t: 'Motor kurye', d: `${formatTL(settings.freeDeliveryThreshold ?? 750)} üzeri ücretsiz` },
              { i: IconTruck, t: 'Araçla', d: `${settings.carWeightThresholdKg ?? 25} kg ve üzeri siparişler` },
              { i: IconCash, t: 'Kapıda ödeme', d: 'Nakit / kart' },
            ].map((x) => (
              <Paper key={x.t} p="sm" withBorder ta="center">
                <x.i size={22} color="#269a45" />
                <Text fw={700} fz="xs">
                  {x.t}
                </Text>
                <Text fz={11} c="dimmed">
                  {x.d}
                </Text>
              </Paper>
            ))}
          </SimpleGrid>
        </Stack>
      </SimpleGrid>

      {related.length > 0 && (
        <section className="km-section" style={{ marginTop: 24 }}>
          <SectionHeader title="Bunlar da ilgini çekebilir" />
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  )
}
