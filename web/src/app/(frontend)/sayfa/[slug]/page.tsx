import { Paper, Text, Typography } from '@mantine/core'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { pageMetadata } from '@/components/seo/site'
import { PageHeader } from '@/components/ui/PageHeader'
import { getPage } from '@/lib/data'

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) return { title: 'Sayfa bulunamadı', robots: { index: false } }
  // S.S.S. kendi rotasında (/sss) — kopya içerik sayılmasın
  return pageMetadata({ title: page.title, description: page.summary, path: slug === 'sss' ? '/sss' : `/sayfa/${slug}` })
}

export default async function CmsPage({ params }: Props) {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) notFound()

  return (
    <>
      <PageHeader title={page.title} subtitle={page.summary ?? undefined} crumbs={[{ label: page.title }]} />
      <div className="km-container">
        <section className="km-section">
          <Paper p={{ base: 'lg', sm: 40 }} withBorder maw={860} mx="auto">
            {page.content ? (
              <Typography>
                <RichText data={page.content} />
              </Typography>
            ) : (
              <Text c="dimmed" ta="center">
                Bu sayfanın içeriği hazırlanıyor. Sorularınız için bizimle iletişime geçebilirsiniz.
              </Text>
            )}
            <Text fz="xs" c="dimmed" mt="xl">
              Son güncelleme: {new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long' }).format(new Date(page.updatedAt))}
            </Text>
          </Paper>
        </section>
      </div>
    </>
  )
}
