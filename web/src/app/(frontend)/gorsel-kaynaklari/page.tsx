import { Anchor, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, Text } from '@mantine/core'
import type { Metadata } from 'next'

import { pageMetadata } from '@/components/seo/site'
import { PageHeader } from '@/components/ui/PageHeader'
import headerCredits from '@/data/header-credits.json'
import { getPayloadClient } from '@/lib/data'

export const metadata: Metadata = pageMetadata({
  path: '/gorsel-kaynaklari',
  title: 'Görsel Kaynakları',
  description: 'Köşk Manav sitesinde kullanılan stok fotoğrafların kaynakları, fotoğrafçıları ve lisans bilgileri.',
})
export const revalidate = 3600

// CC BY / CC BY-SA lisanslı stok görseller için zorunlu atıf listesi
export default async function CreditsPage() {
  const payload = await getPayloadClient()
  const media = await payload.find({ collection: 'media', where: { 'credit.license': { exists: true } }, limit: 500, depth: 0 })
  return (
    <>
      <PageHeader title="Görsel Kaynakları" crumbs={[{ label: 'Görsel Kaynakları' }]} />
      <div className="km-container km-section">
        <Text c="dimmed" mb="md" fz="sm">
          Sitedeki bazı ürün fotoğrafları Wikimedia Commons üzerinden, belirtilen lisanslarla kullanılmaktadır.
        </Text>
        <Table striped fz="sm">
          <TableThead>
            <TableTr>
              <TableTh>Görsel</TableTh>
              <TableTh>Yazar</TableTh>
              <TableTh>Lisans</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {media.docs.map((m) => (
              <TableTr key={m.id}>
                <TableTd>
                  {m.credit?.sourceUrl ? (
                    <Anchor href={m.credit.sourceUrl} target="_blank" rel="noopener" fz="sm">
                      {m.alt}
                    </Anchor>
                  ) : (
                    m.alt
                  )}
                </TableTd>
                <TableTd>{m.credit?.author}</TableTd>
                <TableTd>{m.credit?.license}</TableTd>
              </TableTr>
            ))}
            {Object.values(headerCredits).map((h) => (
              <TableTr key={h.source}>
                <TableTd>
                  <Anchor href={h.source} target="_blank" rel="noopener" fz="sm">
                    {h.title}
                  </Anchor>
                </TableTd>
                <TableTd>{h.author}</TableTd>
                <TableTd>{h.license}</TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </div>
    </>
  )
}
