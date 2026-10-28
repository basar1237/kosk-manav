import type { CollectionConfig, Where } from 'payload'

import { adminOnly, isAdmin, isCourier, isCustomer } from '../access'
import { checkoutEndpoint, courierUpdateEndpoint, quoteEndpoint, trackEndpoint } from '../endpoints/orders'
import { pickCourier } from '../lib/assignCourier'
import { orderEmailHtml } from '../lib/orderEmail'
import { notifyAdmin, notifyCustomer } from '../lib/notify'
import { DELIVERY_VEHICLES, ORDER_STATUSES, PAYMENT_METHODS } from '../shared/constants'
import { formatTL } from '../shared/pricing'

const opts = (rec: Record<string, string>) => Object.entries(rec).map(([value, label]) => ({ value, label }))

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Sipariş', plural: 'Siparişler' },
  admin: {
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'customerName', 'neighborhood', 'total', 'paymentMethod', 'deliveryVehicle', 'status', 'createdAt'],
    group: 'Mağaza',
    listSearchableFields: ['orderNumber', 'customerName', 'phone'],
  },
  defaultSort: '-createdAt',
  access: {
    // Admin: hepsi. Kurye: kendisine atananlar. Müşteri: kendi siparişleri.
    read: ({ req }) => {
      if (isAdmin(req)) return true
      if (isCourier(req)) return { courier: { equals: req.user!.id } } as Where
      if (isCustomer(req)) return { customer: { equals: req.user!.id } } as Where
      return false
    },
    // Sipariş sadece /api/orders/checkout üzerinden (sunucu fiyat hesabıyla) oluşur
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  endpoints: [quoteEndpoint, checkoutEndpoint, trackEndpoint, courierUpdateEndpoint],
  hooks: {
    beforeChange: [
      // Otomatik kurye ataması (Site Ayarları > Teslimat'tan kapatılabilir)
      async ({ data, operation, req }) => {
        if (operation !== 'create' || data.courier) return data
        const settings = await req.payload.findGlobal({ slug: 'site-settings', depth: 0, req })
        if (settings.autoAssignCourier === false) return data
        const courier = await pickCourier(req.payload, data.deliveryVehicle, req)
        if (courier) {
          data.courier = courier.id
          req.context.assignedCourier = `${courier.name} (${courier.vehicle === 'car' ? 'araç' : 'motor'})`
        }
        return data
      },
      ({ data, originalDoc, operation }) => {
        const prev = originalDoc?.status
        if (operation === 'create' || (data.status && data.status !== prev)) {
          data.statusHistory = [...(data.statusHistory ?? originalDoc?.statusHistory ?? []), { status: data.status ?? 'pending', at: new Date().toISOString() }]
          if (data.status === 'delivered') data.deliveredAt = new Date().toISOString()
        }
        // Kurye atanınca sipariş otomatik "yolda" değil; kurye uygulamadan başlatır.
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // Not: e-posta satırında kullanılan req.context.assignedCourier beforeChange'te doldurulur
        const { payload } = req
        if (operation === 'create') {
          const items = (doc.items ?? []) as { name: string; quantity: number; unit: string; lineTotal: number }[]
          await notifyAdmin(payload, {
            subject: `🛒 YENİ SİPARİŞ ${doc.orderNumber} — ${formatTL(doc.total)} (${PAYMENT_METHODS[doc.paymentMethod as keyof typeof PAYMENT_METHODS]})`,
            lines: [
              `Müşteri: ${doc.customerName}`,
              `Telefon: ${doc.phone}`,
              `Adres: ${doc.neighborhood} Mah. ${doc.address}`,
              doc.directions ? `Tarif: ${doc.directions}` : '',
              `Ödeme: ${PAYMENT_METHODS[doc.paymentMethod as keyof typeof PAYMENT_METHODS]}`,
              `Teslimat: ${DELIVERY_VEHICLES[doc.deliveryVehicle as keyof typeof DELIVERY_VEHICLES]} (${doc.totalWeightKg} kg)`,
              doc.note ? `Not: ${doc.note}` : '',
              req.context.assignedCourier
                ? `Kurye: ${req.context.assignedCourier} — otomatik atandı`
                : '⚠️ Kurye: ATANMADI (çevrimiçi uygun kurye yok) — panelden atayın',
              '',
              ...items.map((i) => `• ${i.name} — ${i.quantity} ${i.unit} = ${formatTL(i.lineTotal)}`),
              '',
              `Ara toplam: ${formatTL(doc.subtotal)}`,
              doc.discount ? `İndirim: -${formatTL(doc.discount)} (${doc.discountLabel})` : '',
              `Teslimat: ${formatTL(doc.deliveryFee)}`,
              `TOPLAM: ${formatTL(doc.total)}`,
            ].filter((l) => l !== ''),
            html: orderEmailHtml(doc, 'admin'),
          })
          await notifyCustomer(payload, doc.email, `Siparişiniz alındı — ${doc.orderNumber}`, orderEmailHtml(doc, 'customer'))
          return
        }
        if (previousDoc && previousDoc.status !== doc.status) {
          const label = ORDER_STATUSES[doc.status as keyof typeof ORDER_STATUSES]
          await notifyCustomer(payload, doc.email, `Siparişiniz: ${label} — ${doc.orderNumber}`, orderEmailHtml(doc, 'status'))
          if (doc.status === 'cancelled' || doc.status === 'delivered') {
            await notifyAdmin(payload, { subject: `Sipariş ${doc.orderNumber}: ${label}`, lines: [`${doc.customerName} • ${formatTL(doc.total)}`] })
          }
        }
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'orderNumber', label: 'Sipariş no', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
        { name: 'trackingCode', label: 'Takip kodu', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true } },
      ],
    },
    {
      name: 'status',
      label: 'Durum',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: opts(ORDER_STATUSES),
      admin: { position: 'sidebar' },
    },
    {
      name: 'courier',
      label: 'Kurye',
      type: 'relationship',
      relationTo: 'couriers',
      admin: { position: 'sidebar' },
    },
    {
      name: 'deliveryVehicle',
      label: 'Teslimat aracı',
      type: 'select',
      options: opts(DELIVERY_VEHICLES),
      defaultValue: 'motor',
      admin: { position: 'sidebar' },
    },
    { name: 'customer', label: 'Üye müşteri', type: 'relationship', relationTo: 'customers', admin: { position: 'sidebar' } },
    {
      type: 'collapsible',
      label: 'Müşteri & Adres',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'customerName', label: 'Ad Soyad', type: 'text', required: true },
            { name: 'phone', label: 'Telefon', type: 'text', required: true },
            { name: 'email', label: 'E-posta', type: 'email' },
          ],
        },
        { name: 'neighborhood', label: 'Mahalle', type: 'text', required: true },
        { name: 'address', label: 'Açık adres', type: 'textarea', required: true },
        { name: 'directions', label: 'Adres tarifi', type: 'text' },
        { name: 'note', label: 'Sipariş notu', type: 'textarea' },
      ],
    },
    {
      name: 'items',
      label: 'Ürünler',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'product', label: 'Ürün', type: 'relationship', relationTo: 'products' },
            { name: 'name', label: 'Ad', type: 'text', required: true },
            { name: 'unit', label: 'Birim', type: 'text', required: true },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'quantity', label: 'Miktar', type: 'number', required: true },
            { name: 'unitPrice', label: 'Birim fiyat', type: 'number', required: true },
            { name: 'lineTotal', label: 'Tutar', type: 'number', required: true },
            { name: 'bulkApplied', label: 'Toplu fiyat', type: 'checkbox' },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Tutar & Ödeme',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'subtotal', label: 'Ara toplam', type: 'number', required: true },
            { name: 'discount', label: 'İndirim', type: 'number', defaultValue: 0 },
            { name: 'deliveryFee', label: 'Teslimat', type: 'number', defaultValue: 0 },
            { name: 'total', label: 'Toplam', type: 'number', required: true },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'discountLabel', label: 'İndirim açıklaması', type: 'text' },
            { name: 'couponCode', label: 'Kupon', type: 'text' },
            { name: 'totalWeightKg', label: 'Toplam ağırlık (kg)', type: 'number' },
          ],
        },
        {
          name: 'paymentMethod',
          label: 'Ödeme yöntemi',
          type: 'select',
          required: true,
          defaultValue: 'cash',
          options: opts(PAYMENT_METHODS),
        },
        {
          name: 'source',
          label: 'Kanal',
          type: 'select',
          defaultValue: 'web',
          options: [
            { label: 'Web', value: 'web' },
            { label: 'Mobil uygulama', value: 'app' },
            { label: 'Telefon', value: 'phone' },
          ],
        },
      ],
    },
    {
      name: 'statusHistory',
      label: 'Durum geçmişi',
      type: 'array',
      admin: { readOnly: true, initCollapsed: true },
      fields: [
        { name: 'status', type: 'select', options: opts(ORDER_STATUSES) },
        { name: 'at', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    { name: 'deliveredAt', label: 'Teslim zamanı', type: 'date', admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
