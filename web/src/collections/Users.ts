import type { CollectionConfig } from 'payload'

import { adminOnly, isAdmin } from '../access'

// CMS yöneticileri — panele SADECE bunlar girer, tek işleri içerik/sipariş yönetimi.
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Yönetici', plural: 'Yöneticiler' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'updatedAt'], group: 'Ayarlar' },
  auth: true,
  access: {
    admin: ({ req }) => isAdmin(req),
    create: adminOnly,
    read: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [{ name: 'name', label: 'Ad Soyad', type: 'text', required: true }],
}
