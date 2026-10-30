import type { Access, CollectionConfig, Where } from 'payload'

import { adminOnly, isAdmin } from '../access'
import { revalidateOnChange, revalidateOnDelete } from '../lib/revalidate'

/** Yayında ve şu an başlangıç–bitiş aralığında olan bannerlar (boş tarih = sınırsız) */
export const activeBannerWhere = (now = new Date()): Where => {
  const iso = now.toISOString()
  return {
    and: [
      { active: { equals: true } },
      { or: [{ startsAt: { exists: false } }, { startsAt: { less_than_equal: iso } }] },
      { or: [{ endsAt: { exists: false } }, { endsAt: { greater_than_equal: iso } }] },
    ],
  }
}

// Admin hepsini görür; diğer herkes (site, mobil uygulama, REST) yalnızca yayındaki ve
// süresi içindeki bannerları. Süresi dolan reklam hiçbir istemciye ulaşmaz.
const readActiveOrAdmin: Access = ({ req }) => (isAdmin(req) ? true : activeBannerWhere())

// Reklam / kampanya alanları — sitede ve mobil uygulamada aynı yerleşimlerde gösterilir.
export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Reklam / Banner', plural: 'Reklamlar & Bannerlar' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'placement', 'active', 'startsAt', 'endsAt'], group: 'Kampanya' },
  defaultSort: 'sortOrder',
  access: { read: readActiveOrAdmin, create: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: { afterChange: [revalidateOnChange], afterDelete: [revalidateOnDelete] },
  fields: [
    { name: 'title', label: 'Başlık', type: 'text', required: true },
    { name: 'subtitle', label: 'Alt başlık', type: 'textarea' },
    {
      name: 'placement',
      label: 'Yerleşim',
      type: 'select',
      required: true,
      defaultValue: 'hero',
      options: [
        { label: 'Ana sayfa slider (büyük)', value: 'hero' },
        { label: 'Ana sayfa orta şerit', value: 'home_middle' },
        { label: 'Kategori sayfası üstü', value: 'category_top' },
        { label: 'Sepet sayfası', value: 'cart' },
        { label: 'Mobil uygulama', value: 'app' },
      ],
    },
    { name: 'image', label: 'Görsel', type: 'upload', relationTo: 'media' },
    { name: 'emoji', label: 'Emoji (görsel yoksa)', type: 'text', defaultValue: '🍉' },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', label: 'Buton yazısı', type: 'text', defaultValue: 'Alışverişe Başla' },
        { name: 'link', label: 'Bağlantı', type: 'text', defaultValue: '/urunler' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'bgColor', label: 'Arka plan', type: 'text', defaultValue: '#1f7f39' },
        { name: 'textColor', label: 'Yazı rengi', type: 'text', defaultValue: '#ffffff' },
      ],
    },
    { name: 'sponsor', label: 'Sponsor / reklam veren (varsa)', type: 'text' },
    {
      type: 'row',
      fields: [
        {
          name: 'startsAt',
          label: 'Başlangıç',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Boşsa hemen yayında.' },
        },
        {
          name: 'endsAt',
          label: 'Bitiş',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Bu andan sonra sitede ve uygulamada gösterilmez. Boşsa süresiz.' },
        },
      ],
    },
    { name: 'active', label: 'Aktif', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'sortOrder', label: 'Sıra', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
  ],
}
