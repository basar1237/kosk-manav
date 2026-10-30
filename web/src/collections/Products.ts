import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { adminOnly, publishedOrAdmin } from '../access'
import { revalidateOnChange, revalidateOnDelete } from '../lib/revalidate'
import { MONTHS, UNITS } from '../shared/constants'
import { slugField } from '../lib/slug'

// Stok takibi: miktar 0'a inince satışa kapat; otomatik kapanmış ürüne tekrar stok girilince aç
const syncInStock: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const qty = data.stockQty !== undefined ? data.stockQty : originalDoc?.stockQty
  if (qty == null || qty === '') return data
  if (Number(qty) <= 0) data.inStock = false
  else if (originalDoc?.stockQty != null && originalDoc.stockQty <= 0 && originalDoc.inStock === false && data.inStock !== true) data.inStock = true
  return data
}

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Ürün', plural: 'Ürünler' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'price', 'unit', 'inStock', 'stockQty', 'isSeasonal', 'active'],
    group: 'Mağaza',
    listSearchableFields: ['name', 'slug'],
  },
  defaultSort: 'sortOrder',
  access: { read: publishedOrAdmin('active'), create: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: { beforeChange: [syncInStock], afterChange: [revalidateOnChange], afterDelete: [revalidateOnDelete] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Genel',
          fields: [
            { name: 'name', label: 'Ürün adı', type: 'text', required: true },
            { name: 'category', label: 'Kategori', type: 'relationship', relationTo: 'categories', required: true, index: true },
            {
              type: 'row',
              fields: [
                { name: 'price', label: 'Satış fiyatı (₺)', type: 'number', required: true, min: 0 },
                {
                  name: 'compareAtPrice',
                  label: 'Eski fiyat (₺) — indirim göstermek için',
                  type: 'number',
                  min: 0,
                },
                {
                  name: 'unit',
                  label: 'Birim',
                  type: 'select',
                  required: true,
                  defaultValue: 'kg',
                  options: Object.entries(UNITS).map(([value, u]) => ({ value, label: u.label })),
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'weightPerUnitKg', label: 'Birim ağırlık (kg) — adet/kasa için', type: 'number', min: 0, defaultValue: 0.5 },
                { name: 'origin', label: 'Menşei', type: 'text', defaultValue: 'Osmaniye' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'isWeighed',
                  label: 'Tartılı ürün (kapıda tutar değişebilir)',
                  type: 'checkbox',
                  admin: { description: 'Boş bırakılırsa birimi kg olan ürünler tartılı sayılır.' },
                  hooks: {
                    // Seçilmemişse birime göre varsayılan: kg → tartılı
                    beforeChange: [({ value, siblingData }) => (typeof value === 'boolean' ? value : siblingData?.unit === 'kg')],
                  },
                },
                { name: 'approxNote', label: 'Yaklaşık gramaj notu', type: 'text', admin: { placeholder: '1 adet ≈ 250 g' } },
              ],
            },
            { name: 'emoji', label: 'Emoji (görsel yoksa)', type: 'text', defaultValue: '🥬' },
            { name: 'images', label: 'Görseller', type: 'upload', relationTo: 'media', hasMany: true },
            { name: 'description', label: 'Açıklama', type: 'textarea' },
          ],
        },
        {
          label: 'Mevsim & Vitrin',
          fields: [
            {
              name: 'isSeasonal',
              label: 'Mevsim ürünü (kavun, karpuz vb.)',
              type: 'checkbox',
              defaultValue: false,
            },
            {
              name: 'seasonMonths',
              label: 'Mevsim ayları',
              type: 'select',
              hasMany: true,
              options: MONTHS.map((m, i) => ({ label: m, value: String(i + 1) })),
              admin: { condition: (data) => Boolean(data?.isSeasonal) },
            },
            { name: 'isFeatured', label: 'Çok satanlarda göster', type: 'checkbox', defaultValue: false },
            { name: 'badge', label: 'Rozet (örn: Yerli, Organik, Yeni)', type: 'text' },
          ],
        },
        {
          label: 'Toplu Alım',
          description: 'Miktar kademeye ulaşınca birim fiyat otomatik düşer (esnaf / toplu alım).',
          fields: [
            {
              name: 'bulkTiers',
              label: 'Toplu fiyat kademeleri',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'minQty', label: 'En az miktar', type: 'number', required: true, min: 1 },
                    { name: 'unitPrice', label: 'Birim fiyat (₺)', type: 'number', required: true, min: 0 },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    slugField('name'),
    { name: 'active', label: 'Yayında', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'inStock', label: 'Stokta', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    {
      name: 'stockQty',
      label: 'Stok miktarı',
      type: 'number',
      min: 0,
      admin: { position: 'sidebar', description: 'Boş = takip yok. Ürünün biriminde (kg/adet…). Siparişte düşer, iptalde geri eklenir; 0 olunca satışa kapanır.' },
    },
    {
      name: 'lowStockThreshold',
      label: 'Az stok uyarı eşiği',
      type: 'number',
      min: 0,
      admin: { position: 'sidebar', description: 'Stok bu miktara inince yöneticiye bildirim gider' },
    },
    { name: 'sortOrder', label: 'Sıra', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
  ],
}
