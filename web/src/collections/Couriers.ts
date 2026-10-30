import type { CollectionConfig } from 'payload'

import { adminOnly, adminOrSelf, LOGIN_LOCK } from '../access'
import { courierLocationEndpoint } from '../endpoints/courier'

// Kuryeler: kurye uygulaması / /kurye sayfası ile giriş yapar, CMS paneline GİREMEZ.
// Panelde sadece kurye eklemek ve siparişe atamak için listelenir.
export const Couriers: CollectionConfig = {
  slug: 'couriers',
  labels: { singular: 'Kurye', plural: 'Kuryeler' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'phone', 'vehicle', 'isOnline'], group: 'Teslimat' },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    cookies: { sameSite: 'Lax' },
    ...LOGIN_LOCK,
  },
  access: {
    create: adminOnly,
    read: adminOrSelf('couriers'),
    update: adminOnly,
    delete: adminOnly,
    unlock: adminOnly,
  },
  endpoints: [courierLocationEndpoint],
  fields: [
    { name: 'name', label: 'Ad Soyad', type: 'text', required: true },
    { name: 'phone', label: 'Telefon', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'vehicle',
          label: 'Araç',
          type: 'select',
          defaultValue: 'motor',
          options: [
            { label: 'Motor', value: 'motor' },
            { label: 'Araba / Kamyonet', value: 'car' },
          ],
        },
        { name: 'plate', label: 'Plaka', type: 'text' },
      ],
    },
    { name: 'isOnline', label: 'Çevrimiçi', type: 'checkbox', defaultValue: false, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'lastLocation',
      label: 'Son konum',
      type: 'group',
      admin: { readOnly: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'lat', type: 'number' },
            { name: 'lng', type: 'number' },
            { name: 'heading', type: 'number' },
            { name: 'updatedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
          ],
        },
      ],
    },
  ],
}
