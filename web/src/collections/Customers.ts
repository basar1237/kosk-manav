import type { CollectionConfig } from 'payload'

import { adminFieldOnly, adminOnly, adminOrSelf, anyone, LOGIN_LOCK } from '../access'

// Site + mobil uygulama müşterileri. Panele GİREMEZ; panelde sadece yöneticiye (users) listelenir:
// müşteri listesi, iletişim bilgisi ve müşteriye özel indirim tanımlama.
// Şifre hash/salt alanları Payload tarafından her zaman gizlidir (API'de de dönmez).
export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Müşteri', plural: 'Müşteriler' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'phone', 'discountPercent', 'createdAt'],
    listSearchableFields: ['name', 'email', 'phone'],
    group: 'Mağaza',
    description: 'Siteye / uygulamaya üye müşteriler. Müşteriye özel indirim buradan tanımlanır.',
    // Panele zaten yalnızca yöneticiler girer; yine de menüde sadece onlara göster
    hidden: ({ user }) => user?.collection !== 'users',
  },
  defaultSort: '-createdAt',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 30, // 30 gün — mobilde sürekli giriş istemesin
    cookies: { sameSite: 'Lax' },
    ...LOGIN_LOCK,
  },
  access: {
    create: anyone, // üye ol
    read: adminOrSelf('customers'),
    update: adminOrSelf('customers'),
    delete: adminOrSelf('customers'),
    unlock: adminOnly,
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
      // Müşteri kendi indirimini görür ama DEĞİŞTİREMEZ: yazma yalnızca yönetici (API'den gelen değer yok sayılır)
      access: { create: adminFieldOnly, update: adminFieldOnly },
      admin: { position: 'sidebar', description: 'Üye girişiyle verilen siparişlere uygulanır (0 = yok, en fazla %50). Kupon / kademe indirimiyle toplanmaz, en avantajlısı geçerli olur.' },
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
