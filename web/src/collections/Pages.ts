import type { CollectionConfig } from 'payload'

import { adminOnly, anyone } from '../access'
import { revalidateOnChange, revalidateOnDelete } from '../lib/revalidate'
import { slugField } from '../lib/slug'

// Hakkımızda, SSS, KVKK, Mesafeli Satış, İade gibi metin sayfaları
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Sayfa', plural: 'Sayfalar' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'updatedAt'], group: 'İçerik' },
  access: { read: anyone, create: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: { afterChange: [revalidateOnChange], afterDelete: [revalidateOnDelete] },
  fields: [
    { name: 'title', label: 'Başlık', type: 'text', required: true },
    slugField('title'),
    { name: 'summary', label: 'Kısa özet', type: 'textarea' },
    { name: 'content', label: 'İçerik', type: 'richText' },
    {
      name: 'faq',
      label: 'Soru-Cevap (SSS sayfası için)',
      type: 'array',
      fields: [
        { name: 'question', label: 'Soru', type: 'text', required: true },
        { name: 'answer', label: 'Cevap', type: 'textarea', required: true },
      ],
    },
  ],
}
