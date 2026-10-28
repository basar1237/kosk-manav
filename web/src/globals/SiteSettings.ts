import type { GlobalConfig } from 'payload'

import { adminOnly, anyone } from '../access'
import { revalidateGlobal } from '../lib/revalidate'
import { DEFAULT_NEIGHBORHOODS, DEFAULT_STORE_LOCATION, WEEKDAYS } from '../shared/constants'
import { DEFAULT_PRICING } from '../shared/pricing'
import { DEFAULT_OPENING_HOURS, DEFAULT_SAME_DAY_CUTOFF_MINUTES, DEFAULT_SLOTS, HHMM_RE } from '../shared/schedule'

const hhmm = (v: unknown) => (typeof v === 'string' && HHMM_RE.test(v.trim()) ? true : 'SS:DD biçiminde yazın (örn. 07:00)')

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Ayarları',
  admin: { group: 'Ayarlar' },
  access: { read: anyone, update: adminOnly },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Mağaza',
          fields: [
            { name: 'storeName', label: 'Mağaza adı', type: 'text', defaultValue: 'Köşk Manav' },
            { name: 'announcement', label: 'Üst duyuru şeridi', type: 'text', defaultValue: '🛵 750₺ üzeri ücretsiz teslimat • Kapıda nakit veya kart' },
            {
              type: 'row',
              fields: [
                { name: 'phone', label: 'Telefon', type: 'text', defaultValue: '0 (328) 000 00 00' },
                { name: 'whatsapp', label: 'WhatsApp (90 ile, boşluksuz)', type: 'text', defaultValue: '905000000000' },
                { name: 'email', label: 'İletişim e-postası', type: 'email', defaultValue: 'basaryldrm1237@gmail.com' },
              ],
            },
            { name: 'address', label: 'Adres', type: 'textarea', defaultValue: 'Osmaniye Merkez, Osmaniye' },
            { name: 'workingHours', label: 'Çalışma saatleri', type: 'text', defaultValue: 'Her gün 07:00 – 01:00' },
            {
              type: 'row',
              fields: [
                { name: 'storeLat', label: 'Mağaza enlem', type: 'number', defaultValue: DEFAULT_STORE_LOCATION.lat },
                { name: 'storeLng', label: 'Mağaza boylam', type: 'number', defaultValue: DEFAULT_STORE_LOCATION.lng },
              ],
            },
            {
              name: 'social',
              label: 'Sosyal medya',
              type: 'group',
              fields: [
                { name: 'instagram', type: 'text' },
                { name: 'facebook', type: 'text' },
                { name: 'tiktok', type: 'text' },
                { name: 'youtube', type: 'text' },
              ],
            },
            {
              name: 'appLinks',
              label: 'Uygulama mağaza linkleri',
              type: 'group',
              fields: [
                { name: 'ios', label: 'App Store', type: 'text' },
                { name: 'android', label: 'Google Play', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'Teslimat & Fiyat',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'minOrderAmount', label: 'Minimum sipariş (₺)', type: 'number', defaultValue: DEFAULT_PRICING.minOrderAmount },
                { name: 'freeDeliveryThreshold', label: 'Motor: ücretsiz teslimat eşiği (₺)', type: 'number', defaultValue: DEFAULT_PRICING.freeDeliveryThreshold },
                { name: 'motorDeliveryFee', label: 'Motor teslimat ücreti (₺)', type: 'number', defaultValue: DEFAULT_PRICING.motorDeliveryFee },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'carWeightThresholdKg', label: 'Bu ağırlık ve üstü araçla gider (kg)', type: 'number', defaultValue: DEFAULT_PRICING.carWeightThresholdKg },
                { name: 'carDeliveryFee', label: 'Araç teslimat ücreti (₺)', type: 'number', defaultValue: DEFAULT_PRICING.carDeliveryFee },
                { name: 'carFreeDeliveryThreshold', label: 'Araç: ücretsiz teslimat eşiği (₺)', type: 'number', defaultValue: DEFAULT_PRICING.carFreeDeliveryThreshold },
              ],
            },
            {
              name: 'cartTierDiscounts',
              label: 'Sepet tutarına göre indirim kademeleri',
              type: 'array',
              defaultValue: DEFAULT_PRICING.cartTierDiscounts,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'minTotal', label: 'Sepet en az (₺)', type: 'number', required: true },
                    { name: 'percent', label: 'İndirim (%)', type: 'number', required: true },
                  ],
                },
              ],
            },
            {
              name: 'neighborhoods',
              label: 'Teslimat yapılan mahalleler (Osmaniye Merkez)',
              type: 'array',
              defaultValue: DEFAULT_NEIGHBORHOODS.map((name) => ({ name })),
              fields: [{ name: 'name', label: 'Mahalle', type: 'text', required: true }],
            },
            { name: 'avgDeliveryMinutes', label: 'Ortalama teslim süresi (dk)', type: 'number', defaultValue: 40 },
            {
              name: 'autoAssignCourier',
              label: 'Kuryeyi otomatik ata',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Çevrimiçi + araç tipi uygun + en az işi olan + dükkâna en yakın kurye seçilir. Uygun kurye yoksa ilk çevrimiçi olana verilir.' },
            },
            { name: 'acceptingOrders', label: 'Sipariş alımı açık', type: 'checkbox', defaultValue: true },
          ],
        },
        {
          label: 'Saatler & Randevu',
          fields: [
            {
              name: 'openingHours',
              label: 'Çalışma saatleri',
              type: 'array',
              defaultValue: DEFAULT_OPENING_HOURS,
              admin: {
                description: 'Kapanış açılıştan erkense gece yarısını geçer (07:00 – 01:00). Listede olmayan gün kapalı sayılır. Saatler Türkiye saatidir.',
                initCollapsed: true,
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'day', label: 'Gün', type: 'select', required: true, options: WEEKDAYS.map((label, i) => ({ label, value: String(i) })) },
                    { name: 'open', label: 'Açılış', type: 'text', required: true, defaultValue: '07:00', validate: hhmm },
                    { name: 'close', label: 'Kapanış', type: 'text', required: true, defaultValue: '01:00', validate: hhmm },
                  ],
                },
              ],
            },
            {
              name: 'slots',
              label: 'Randevulu teslimat aralıkları',
              type: 'array',
              defaultValue: DEFAULT_SLOTS,
              admin: { description: 'Müşteri bugün veya yarın için bu aralıklardan birini seçer. Kapasite = o aralığa alınacak en fazla sipariş.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'start', label: 'Başlangıç', type: 'text', required: true, validate: hhmm },
                    { name: 'end', label: 'Bitiş', type: 'text', required: true, validate: hhmm },
                    { name: 'capacity', label: 'Kapasite', type: 'number', required: true, min: 0, defaultValue: 10 },
                  ],
                },
              ],
            },
            {
              name: 'sameDayCutoffMinutes',
              label: 'Aynı gün randevu için en az kaç dk önceden (dk)',
              type: 'number',
              min: 0,
              defaultValue: DEFAULT_SAME_DAY_CUTOFF_MINUTES,
            },
          ],
        },
        {
          label: 'Bildirim',
          fields: [
            {
              name: 'orderNotificationEmails',
              label: 'Sipariş bildirimi gidecek e-postalar',
              type: 'array',
              defaultValue: [{ email: 'basaryldrm1237@gmail.com' }],
              fields: [{ name: 'email', type: 'email', required: true }],
            },
          ],
        },
      ],
    },
  ],
}
