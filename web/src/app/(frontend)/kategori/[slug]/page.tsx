import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd, pageMetadata } from '@/components/seo/site'
import { BannerSlide } from '@/components/shop/HeroCarousel'
import { ProductBrowser } from '@/components/shop/ProductBrowser'
import { PageHeader } from '@/components/ui/PageHeader'
import { getBanners, getCategories, getProducts, mediaUrl, toBanner, toCard } from '@/lib/data'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const cat = (await getCategories()).find((c) => c.slug === slug)
  if (!cat) return { title: 'Kategori bulunamadı', robots: { index: false } }
  return pageMetadata({
    title: `${cat.name} — Osmaniye online manav`,
    description: cat.description ?? `${cat.name}: günlük taze, Osmaniye Merkez'e kurye ile kapına. Kapıda nakit veya kartla öde.`,
    path: `/kategori/${cat.slug}`,
    image: mediaUrl(cat.image),
    imageAlt: cat.name,
  })
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params
  const categories = await getCategories()
  const category = categories.find((c) => c.slug === slug)
  if (!category) notFound()
  const [products, banners] = await Promise.all([getProducts({ where: { category: { equals: category.id } }, limit: 300 }), getBanners('category_top')])

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Ana Sayfa', path: '/' },
          { name: 'Ürünler', path: '/urunler' },
          { name: category.name, path: `/kategori/${category.slug}` },
        ])}
      />
      <PageHeader
        image={mediaUrl(category.image, 'card') ?? 'urunler'}
        title={`${category.emoji ?? ''} ${category.name}`}
        subtitle={category.description ?? 'Günlük taze, Osmaniye Merkez’e kapına kadar.'}
        crumbs={[{ label: 'Ürünler', href: '/urunler' }, { label: category.name }]}
      />
      <div className="km-container km-section">
        {banners[0] && (
          <div style={{ marginBottom: 20 }}>
            <BannerSlide b={toBanner(banners[0])} compact />
          </div>
        )}
        <ProductBrowser products={products.map(toCard)} showCategoryFilter={false} />
      </div>
    </>
  )
}
