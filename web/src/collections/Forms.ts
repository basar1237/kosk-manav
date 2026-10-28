import type { CollectionConfig } from 'payload'

import { adminOnly, anyone } from '../access'
import { notifyAdmin } from '../lib/notify'

// İletişim formu
export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  labels: { singular: 'İletişim Mesajı', plural: 'İletişim Mesajları' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'phone', 'subject', 'status', 'createdAt'], group: 'Talepler' },
  access: { create: anyone, read: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return
        await notifyAdmin(req.payload, {
          subject: `📩 Yeni iletişim mesajı: ${doc.name}`,
          lines: [`Ad: ${doc.name}`, `Telefon: ${doc.phone}`, `E-posta: ${doc.email ?? '-'}`, `Konu: ${doc.subject ?? '-'}`, '', doc.message],
        })
      },
    ],
  },
  fields: [
    { name: 'name', label: 'Ad Soyad', type: 'text', required: true },
    { name: 'phone', label: 'Telefon', type: 'text', required: true },
    { name: 'email', label: 'E-posta', type: 'email' },
    { name: 'subject', label: 'Konu', type: 'text' },
    { name: 'message', label: 'Mesaj', type: 'textarea', required: true },
    {
      name: 'status',
      label: 'Durum',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'Yeni', value: 'new' },
        { label: 'Dönüş yapıldı', value: 'done' },
      ],
      access: { create: () => false },
      admin: { position: 'sidebar' },
    },
  ],
}

// Toplu sipariş talebi (restoran, kafe, otel, büyük aile siparişi)
export const BulkRequests: CollectionConfig = {
  slug: 'bulk-requests',
  labels: { singular: 'Toplu Sipariş Talebi', plural: 'Toplu Sipariş Talepleri' },
  admin: { useAsTitle: 'businessName', defaultColumns: ['businessName', 'contactName', 'phone', 'frequency', 'status', 'createdAt'], group: 'Talepler' },
  access: { create: anyone, read: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return
        await notifyAdmin(req.payload, {
          subject: `🚚 Yeni TOPLU sipariş talebi: ${doc.businessName}`,
          lines: [
            `İşletme: ${doc.businessName}`,
            `Yetkili: ${doc.contactName}`,
            `Telefon: ${doc.phone}`,
            `Sıklık: ${doc.frequency ?? '-'}`,
            `Adres: ${doc.address ?? '-'}`,
            '',
            'İstenen ürünler:',
            doc.items,
          ],
        })
      },
    ],
  },
  fields: [
    { name: 'businessName', label: 'İşletme / kurum adı', type: 'text', required: true },
    { name: 'contactName', label: 'Yetkili', type: 'text', required: true },
    { name: 'phone', label: 'Telefon', type: 'text', required: true },
    { name: 'email', label: 'E-posta', type: 'email' },
    { name: 'address', label: 'Adres', type: 'textarea' },
    {
      name: 'frequency',
      label: 'Sıklık',
      type: 'select',
      options: [
        { label: 'Tek seferlik', value: 'once' },
        { label: 'Haftalık', value: 'weekly' },
        { label: 'Günlük', value: 'daily' },
      ],
    },
    { name: 'items', label: 'İstenen ürünler ve miktarlar', type: 'textarea', required: true },
    {
      name: 'status',
      label: 'Durum',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'Yeni', value: 'new' },
        { label: 'Teklif verildi', value: 'quoted' },
        { label: 'Anlaşıldı', value: 'won' },
        { label: 'Olmadı', value: 'lost' },
      ],
      access: { create: () => false },
      admin: { position: 'sidebar' },
    },
  ],
}
