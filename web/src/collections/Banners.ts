import type { CollectionConfig } from 'payload'

import { adminOnly, publishedOrAdmin } from '../access'
import { revalidateOnChange, revalidateOnDelete } from '../lib/revalidate'

// Reklam / kampanya alanları — sitede ve mobil uygulamada aynı yerleşimlerde gösterilir.
export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Reklam / Banner', plural: 'Reklamlar & Bannerlar' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'placement', 'active', 'startsAt', 'endsAt'], group: 'Kampanya' },
  defaultSort: 'sortOrder',
  access: { read: publishedOrAdmin('active'), create: adminOnly, update: adminOnly, delete: adminOnly },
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
        { name: 'startsAt', label: 'Başlangıç', type: 'date' },
        { name: 'endsAt', label: 'Bitiş', type: 'date' },
      ],
    },
    { name: 'active', label: 'Aktif', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'sortOrder', label: 'Sıra', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
  ],
}
