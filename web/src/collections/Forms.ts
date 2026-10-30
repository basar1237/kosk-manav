import { APIError, type CollectionBeforeValidateHook, type CollectionConfig } from 'payload'

import { adminOnly, anyone } from '../access'
import { notifyAdmin } from '../lib/notify'

// Spam koruması (web formları: ContactForm, BulkOrderForm)
// - `website`: bal küpü (honeypot) alanı — kullanıcıya görünmez; doluysa gönderen bottur.
// - `fillMs`: formun açılmasından gönderilmesine kadar geçen süre (ms); çok hızlıysa bottur.
// İkisi de veritabanına yazılmaz (şemada yok), burada ayıklanır. Doğrudan API'ye yazan
// botlara karşı asıl koruma proxy.ts'teki IP başı istek sınırıdır.
const HONEYPOT_FIELD = 'website'
const FILL_TIME_FIELD = 'fillMs'
const MIN_FILL_MS = 2500

const rejectSpam: CollectionBeforeValidateHook = ({ data, operation }) => {
  if (!data) return data
  const raw = data as Record<string, unknown>
  const honeypot = raw[HONEYPOT_FIELD]
  const fillMs = raw[FILL_TIME_FIELD]
  delete raw[HONEYPOT_FIELD]
  delete raw[FILL_TIME_FIELD]
  if (operation !== 'create') return data

  if (typeof honeypot === 'string' ? honeypot.trim() !== '' : honeypot != null && honeypot !== false) {
    throw new APIError('Gönderiminiz alınamadı.', 400, undefined, true)
  }
  // Alan hiç gönderilmediyse (ör. yönetim paneli) süre kontrolü yapılmaz
  if (fillMs !== undefined && !(Number(fillMs) >= MIN_FILL_MS)) {
    throw new APIError('Form çok hızlı gönderildi. Lütfen birkaç saniye bekleyip tekrar deneyin.', 400, undefined, true)
  }
  return data
}

// İletişim formu
export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  labels: { singular: 'İletişim Mesajı', plural: 'İletişim Mesajları' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'phone', 'subject', 'status', 'createdAt'], group: 'Talepler' },
  access: { create: anyone, read: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: {
    beforeValidate: [rejectSpam],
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
    beforeValidate: [rejectSpam],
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
