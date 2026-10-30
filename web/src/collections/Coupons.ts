import type { CollectionConfig } from 'payload'

import { adminOnly } from '../access'
import { normalizeCouponCode } from '../shared/coupon'

export const Coupons: CollectionConfig = {
  slug: 'coupons',
  labels: { singular: 'Kupon', plural: 'Kuponlar' },
  admin: { useAsTitle: 'code', defaultColumns: ['code', 'type', 'value', 'active', 'usedCount', 'validUntil'], group: 'Kampanya' },
  // Kupon listesi gizli; doğrulama checkout/quote endpoint'inde sunucu tarafında yapılır
  access: { read: adminOnly, create: adminOnly, update: adminOnly, delete: adminOnly },
  hooks: {
    beforeValidate: [({ data }) => (data?.code ? { ...data, code: normalizeCouponCode(String(data.code)) } : data)],
  },
  fields: [
    { name: 'code', label: 'Kod', type: 'text', required: true, unique: true },
    { name: 'description', label: 'Açıklama', type: 'text' },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: 'Tür',
          type: 'select',
          required: true,
          defaultValue: 'percent',
          options: [
            { label: 'Yüzde (%)', value: 'percent' },
            { label: 'Sabit (₺)', value: 'fixed' },
          ],
        },
        { name: 'value', label: 'Değer', type: 'number', required: true, min: 0 },
        { name: 'minCartTotal', label: 'En az sepet (₺)', type: 'number', defaultValue: 0 },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'validUntil', label: 'Son geçerlilik', type: 'date' },
        { name: 'usageLimit', label: 'Toplam kullanım limiti (0 = sınırsız)', type: 'number', defaultValue: 0 },
        { name: 'usedCount', label: 'Kullanım', type: 'number', defaultValue: 0, admin: { readOnly: true } },
      ],
    },
    { name: 'firstOrderOnly', label: 'Sadece ilk siparişte', type: 'checkbox', defaultValue: false },
    { name: 'active', label: 'Aktif', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
