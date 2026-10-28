import type { CollectionConfig } from 'payload'

import { adminOnly, anyone } from '../access'
import { revalidateOnChange, revalidateOnDelete } from '../lib/revalidate'
import { slugField } from '../lib/slug'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Kategori', plural: 'Kategoriler' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'sortOrder'], group: 'Mağaza' },
  defaultSort: 'sortOrder',
  access: { read: anyone, create: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: { afterChange: [revalidateOnChange], afterDelete: [revalidateOnDelete] },
  fields: [
    { name: 'name', label: 'Ad', type: 'text', required: true },
    slugField('name'),
    { name: 'emoji', label: 'Emoji (görsel yoksa)', type: 'text', defaultValue: '🥬' },
    { name: 'image', label: 'Görsel', type: 'upload', relationTo: 'media' },
    { name: 'description', label: 'Açıklama', type: 'textarea' },
    { name: 'color', label: 'Kart rengi (hex)', type: 'text', defaultValue: '#edfaf0' },
    { name: 'sortOrder', label: 'Sıra', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
  ],
}
