import type { CollectionConfig } from 'payload'

import { adminOnly, anyone } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Görsel', plural: 'Görseller' },
  admin: { group: 'İçerik' },
  access: {
    read: anyone,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    { name: 'alt', label: 'Alternatif metin', type: 'text', required: true },
    {
      name: 'credit',
      label: 'Görsel kaynağı / lisans (stok görseller için)',
      type: 'group',
      admin: { description: 'CC BY / CC BY-SA görsellerde atıf zorunludur; /gorsel-kaynaklari sayfasında otomatik listelenir.' },
      fields: [
        { name: 'author', label: 'Yazar', type: 'text' },
        { name: 'license', label: 'Lisans', type: 'text' },
        { name: 'sourceUrl', label: 'Kaynak bağlantısı', type: 'text' },
      ],
    },
  ],
  upload: {
    mimeTypes: ['image/*'],
    imageSizes: [
      { name: 'thumbnail', width: 300, height: 300, position: 'centre' },
      { name: 'card', width: 600, height: 600, position: 'centre' },
      { name: 'banner', width: 1600, height: 600, position: 'centre' },
    ],
    adminThumbnail: 'thumbnail',
  },
}
