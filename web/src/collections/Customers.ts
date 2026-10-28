import type { CollectionConfig } from 'payload'

import { adminFieldOnly, adminOrSelf, anyone } from '../access'

// Site + mobil uygulama müşterileri. CMS menüsünde GÖRÜNMEZ, panele giremez.
export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Müşteri', plural: 'Müşteriler' },
  admin: { useAsTitle: 'name', hidden: true },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30, // 30 gün — mobilde sürekli giriş istemesin
    cookies: { sameSite: 'Lax' },
  },
  access: {
    create: anyone, // üye ol
    read: adminOrSelf('customers'),
    update: adminOrSelf('customers'),
    delete: adminOrSelf('customers'),
  },
  fields: [
    { name: 'name', label: 'Ad Soyad', type: 'text', required: true },
    { name: 'phone', label: 'Telefon', type: 'text' },
    {
      name: 'discountPercent',
      label: 'Müşteriye özel indirim (%)',
      type: 'number',
      min: 0,
      max: 50,
      defaultValue: 0,
      access: { create: adminFieldOnly, update: adminFieldOnly },
    },
    { name: 'marketingConsent', label: 'Kampanya bildirimi izni', type: 'checkbox', defaultValue: false },
    { name: 'favorites', label: 'Favori ürünler', type: 'relationship', relationTo: 'products', hasMany: true },
    {
      name: 'addresses',
      label: 'Adresler',
      type: 'array',
      fields: [
        { name: 'title', label: 'Başlık (Ev, İş...)', type: 'text', required: true },
        { name: 'neighborhood', label: 'Mahalle', type: 'text', required: true },
        { name: 'address', label: 'Açık adres', type: 'textarea', required: true },
        { name: 'directions', label: 'Adres tarifi', type: 'text' },
      ],
    },
  ],
}
