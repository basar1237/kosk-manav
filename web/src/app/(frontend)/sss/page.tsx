import { Button, Grid, GridCol, Paper, Stack, Text, Title } from '@mantine/core'
import type { Metadata } from 'next'

import { FaqAccordion } from '@/components/forms/FaqAccordion'
import { JsonLd } from '@/components/seo/JsonLd'
import { faqJsonLd, pageMetadata } from '@/components/seo/site'
import { LinkButton } from '@/components/ui/links'
import { PageHeader } from '@/components/ui/PageHeader'
import { getPage, getSiteSettings } from '@/lib/data'

export const revalidate = 300

export const metadata: Metadata = {
  ...pageMetadata({ path: '/sss' }),
  title: 'Sıkça Sorulan Sorular',
  description: 'Köşk Manav teslimat, ödeme, iade ve sipariş takibi hakkında sıkça sorulan sorular.',
}

export default async function FaqPage() {
  const [page, s] = await Promise.all([getPage('sss'), getSiteSettings()])
  const items = (page?.faq ?? []).map((f) => ({ question: f.question, answer: f.answer }))
  const tel = (s.phone ?? '').replace(/[^\d+]/g, '')

  return (
    <>
      {items.length > 0 && <JsonLd data={faqJsonLd(items)} />}
      <PageHeader
        title={page?.title || 'Sıkça Sorulan Sorular'}
        subtitle={page?.summary || 'Teslimat, ödeme ve iade hakkında merak ettikleriniz.'}
        crumbs={[{ label: 'S.S.S.' }]}
      />
      <div className="km-container">
        <section className="km-section">
          <Grid gutter={{ base: 'md', md: 'xl' }}>
            <GridCol span={{ base: 12, md: 8 }}>
              {items.length > 0 ? (
                <FaqAccordion items={items} />
              ) : (
                <Paper p="xl" withBorder ta="center">
                  <Text fz={48}>🤔</Text>
                  <Text fw={800} c="forest.8" mt="xs">
                    Sorular yakında burada olacak
                  </Text>
                  <Text c="dimmed" fz="sm">
                    Bu arada aklınıza takılan her şeyi bize sorabilirsiniz.
                  </Text>
                </Paper>
              )}
            </GridCol>
            <GridCol span={{ base: 12, md: 4 }}>
              <Paper p="lg" withBorder style={{ background: 'linear-gradient(140deg, #edfaf0, #f4fbe9)' }}>
                <Stack gap="sm">
                  <Title order={3} fz="lg" c="forest.8">
                    Cevabını bulamadın mı?
                  </Title>
                  <Text fz="sm" c="dimmed">
                    {s.workingHours ?? 'Her gün'} arasında bize telefonla, WhatsApp’tan ya da formdan ulaşabilirsin.
                  </Text>
                  {tel && (
                    <Button component="a" href={`tel:${tel}`}>
                      Ara: {s.phone}
                    </Button>
                  )}
                  <LinkButton href="/iletisim" variant="light">
                    İletişim formu
                  </LinkButton>
                </Stack>
              </Paper>
            </GridCol>
          </Grid>
        </section>
      </div>
    </>
  )
}
