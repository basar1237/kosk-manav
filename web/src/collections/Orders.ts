import { ValidationError, type CollectionConfig, type Where } from 'payload'

import { adminOnly, isAdmin, isCourier, isCustomer } from '../access'
import {
  checkoutEndpoint,
  courierAdjustEndpoint,
  courierUpdateEndpoint,
  quoteEndpoint,
  rateEndpoint,
  slotsEndpoint,
  trackEndpoint,
} from '../endpoints/orders'
import { pickingEndpoint } from '../endpoints/picking'
import { pickCourier } from '../lib/assignCourier'
import { orderEmailHtml, slotText } from '../lib/orderEmail'
import { notifyAdmin, notifyCustomer, sendSms } from '../lib/notify'
import { restoreStock } from '../lib/stock'
import {
  DELIVERY_TYPES,
  DELIVERY_VEHICLES,
  ISSUE_TYPES,
  ORDER_FLOW,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  SUBSTITUTION_PREFS,
  type OrderStatus,
} from '../shared/constants'
import { computeFinalTotal, formatTL } from '../shared/pricing'

const opts = (rec: Record<string, string>) => Object.entries(rec).map(([value, label]) => ({ value, label }))

const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
// SMS'te ₺ işareti GSM-TR karakter setinde yok → "123,50 TL"
const smsTL = (n: number) => `${n.toFixed(2).replace('.', ',')} TL`

/**
 * Durum geçiş kuralları (admin dahil): geri gidilmez, ileri atlanabilir; teslim/iptal son durumdur;
 * "Yolda" için kurye atanmış olmalı. İptal, kapanmamış her durumdan yapılabilir.
 */
function statusTransitionError(prev: OrderStatus | undefined, next: OrderStatus, hasCourier: boolean): string | null {
  if (next === 'on_the_way' && !hasCourier) return '"Yolda" durumu için önce kurye atayın'
  if (!prev || prev === next) return null
  if (prev === 'delivered') return 'Teslim edilmiş sipariş başka duruma alınamaz'
  if (prev === 'cancelled') return 'İptal edilmiş sipariş yeniden açılamaz; gerekirse yeni sipariş oluşturun'
  if (next === 'cancelled') return null
  if (ORDER_FLOW.indexOf(next) < ORDER_FLOW.indexOf(prev)) return `Durum geri alınamaz (${ORDER_STATUSES[prev]} → ${ORDER_STATUSES[next]})`
  return null
}

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: 'Sipariş', plural: 'Siparişler' },
  admin: {
    useAsTitle: 'orderNumber',
    defaultColumns: ['orderNumber', 'customerName', 'neighborhood', 'total', 'paymentMethod', 'deliveryVehicle', 'status', 'createdAt'],
    group: 'Mağaza',
    listSearchableFields: ['orderNumber', 'customerName', 'phone'],
    components: { beforeListTable: ['/components/admin/OpsLinks#OpsLinks'] },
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
  endpoints: [quoteEndpoint, checkoutEndpoint, slotsEndpoint, pickingEndpoint, trackEndpoint, courierUpdateEndpoint, courierAdjustEndpoint, rateEndpoint],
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
      // Durum geçiş kontrolü + iptalde stok iadesi (bir kez: stockDeducted bayrağı sıfırlanır)
      async ({ data, originalDoc, operation, req }) => {
        const prev = operation === 'create' ? undefined : (originalDoc?.status as OrderStatus | undefined)
        const next = (data.status ?? prev ?? 'pending') as OrderStatus
        const courier = data.courier !== undefined ? data.courier : originalDoc?.courier
        const error = statusTransitionError(prev, next, courier != null && courier !== '')
        if (error) throw new ValidationError({ collection: 'orders', errors: [{ path: 'status', message: error }], req }, req.t)
        if (next === 'cancelled' && prev !== 'cancelled' && originalDoc?.stockDeducted) {
          await restoreStock(req.payload, originalDoc.items ?? [], req)
          data.stockDeducted = false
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
      // Kesin tutar: kapıda düzenlenen miktarlar (deliveredQty) ve çıkarılan kalemlere göre her kayıtta yeniden hesaplanır
      ({ data, originalDoc }) => {
        const items = (data.items ?? originalDoc?.items ?? []) as { quantity: number; unitPrice: number; deliveredQty?: number | null; removed?: boolean | null }[]
        if (!items.length) return data
        const discount = Number(data.discount ?? originalDoc?.discount ?? 0)
        const deliveryFee = Number(data.deliveryFee ?? originalDoc?.deliveryFee ?? 0)
        data.finalTotal = computeFinalTotal(items, discount, deliveryFee).total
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
              doc.lat != null && doc.lng != null ? `Konum: https://www.google.com/maps/search/?api=1&query=${doc.lat},${doc.lng}` : '',
              `Ödeme: ${PAYMENT_METHODS[doc.paymentMethod as keyof typeof PAYMENT_METHODS]}${doc.paymentMethod === 'cash' && doc.cashChangeFor ? ` (${formatTL(doc.cashChangeFor)} üstü getirilecek)` : ''}`,
              `Teslimat: ${DELIVERY_VEHICLES[doc.deliveryVehicle as keyof typeof DELIVERY_VEHICLES]} (${doc.totalWeightKg} kg) • ${slotText(doc)}`,
              `Ürün yoksa: ${SUBSTITUTION_PREFS[doc.substitutionPref as keyof typeof SUBSTITUTION_PREFS] ?? 'Beni ara'}`,
              [doc.contactless ? '🤲 Temassız teslimat' : '', doc.dontRingBell ? '🔕 Zili çalmayın' : ''].filter(Boolean).join(' • '),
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
          await sendSms(
            doc.phone,
            `Köşk Manav: Siparişiniz alındı (${doc.orderNumber}). Tutar ~${smsTL(doc.total)}, ödeme kapıda. Takip: ${siteUrl()}/siparis-takip/${doc.trackingCode}`,
          )
          return
        }
        if (previousDoc && previousDoc.status !== doc.status) {
          const label = ORDER_STATUSES[doc.status as keyof typeof ORDER_STATUSES]
          await notifyCustomer(payload, doc.email, `Siparişiniz: ${label} — ${doc.orderNumber}`, orderEmailHtml(doc, 'status'))
          const trackUrl = `${siteUrl()}/siparis-takip/${doc.trackingCode}`
          if (doc.status === 'on_the_way') {
            await sendSms(doc.phone, `Köşk Manav: Siparişiniz yola çıktı, birazdan kapınızda. Kuryeyi izleyin: ${trackUrl}`)
          } else if (doc.status === 'delivered') {
            await sendSms(doc.phone, `Köşk Manav: Siparişiniz teslim edildi (${smsTL(doc.finalTotal ?? doc.total)}). Afiyet olsun! Bizi değerlendirin: ${trackUrl}`)
          }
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
    {
      name: 'substitutionPref',
      label: 'Ürün yoksa',
      type: 'select',
      defaultValue: 'call',
      options: opts(SUBSTITUTION_PREFS),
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
        {
          type: 'row',
          fields: [
            { name: 'lat', label: 'Enlem (harita)', type: 'number' },
            { name: 'lng', label: 'Boylam (harita)', type: 'number' },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Teslimat tercihleri',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'deliveryType', label: 'Teslimat zamanı', type: 'select', defaultValue: 'now', options: opts(DELIVERY_TYPES) },
            {
              name: 'slotDate',
              label: 'Randevu günü',
              type: 'date',
              admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' }, condition: (data) => data?.deliveryType === 'scheduled' },
            },
            { name: 'slotLabel', label: 'Saat aralığı', type: 'text', admin: { condition: (data) => data?.deliveryType === 'scheduled' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'contactless', label: 'Temassız teslimat', type: 'checkbox', defaultValue: false },
            { name: 'dontRingBell', label: 'Zili çalmayın', type: 'checkbox', defaultValue: false },
          ],
        },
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
        {
          type: 'row',
          fields: [
            { name: 'isWeighed', label: 'Tartılı', type: 'checkbox' },
            { name: 'deliveredQty', label: 'Kapıda teslim edilen miktar', type: 'number', min: 0, admin: { description: 'Boşsa sipariş miktarı geçerli' } },
            { name: 'removed', label: 'Almadı / Yok', type: 'checkbox' },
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
            { name: 'total', label: 'Toplam (tahmini)', type: 'number', required: true },
            {
              name: 'finalTotal',
              label: 'Kesin tutar (kapıda)',
              type: 'number',
              admin: { readOnly: true, description: 'Kapıda düzenlenen miktarlara göre otomatik hesaplanır' },
            },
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
          name: 'cashChangeFor',
          label: 'Para üstü — kaç TL getirilecek',
          type: 'number',
          min: 0,
          admin: { condition: (data) => data?.paymentMethod === 'cash' },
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
    {
      type: 'collapsible',
      label: 'Değerlendirme',
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'rating', label: 'Puan (1-5)', type: 'number', min: 1, max: 5 },
            { name: 'issueType', label: 'Sorun', type: 'select', options: opts(ISSUE_TYPES) },
            { name: 'ratedAt', label: 'Değerlendirme zamanı', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
          ],
        },
        { name: 'ratingComment', label: 'Yorum', type: 'textarea' },
        { name: 'issueNote', label: 'Sorun açıklaması', type: 'textarea' },
      ],
    },
    {
      name: 'contractAcceptedAt',
      label: 'Sözleşme onayı',
      type: 'date',
      admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'deliveredAt', label: 'Teslim zamanı', type: 'date', admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'stockDeducted',
      label: 'Stoktan düşüldü',
      type: 'checkbox',
      defaultValue: false,
      admin: { readOnly: true, position: 'sidebar', description: 'İptalde miktarlar stoğa geri eklenir' },
    },
  ],
}
