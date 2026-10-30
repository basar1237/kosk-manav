// Web ve mobil uygulamanın ORTAK kullandığı sabitler.
// Bu klasör (src/shared) saf TypeScript'tir: Node/Next/React bağımlılığı İÇERMEZ,
// böylece mobil (Expo) aynı dosyaları doğrudan import edebilir.

export const BRAND = {
  name: 'Köşk Manav',
  slogan: 'Bahçeden kapına, taze ve hızlı',
  city: 'Osmaniye',
  district: 'Merkez',
} as const

export const COLORS = {
  forest: '#2fb552', // parlak taze yeşil (ana marka rengi)
  forestDark: '#1f7f39',
  leaf: '#269a45', // bir ton koyu (hover, ikon)
  tomato: '#ff6200', // vurgu: indirim / kampanya
  sun: '#ffcc00', // vurgu: mevsim rozeti
  lime: '#a8d672', // açık yeşil (vurgu)
  mint: '#edfaf0', // çok açık yeşil (arka plan)
  white: '#ffffff',
  ink: '#1d2b23',
  muted: '#5c7066',
  danger: '#e03131',
  warning: '#f08c00',
} as const

export const UNITS = {
  kg: { label: 'kg', step: 0.5, min: 0.5 },
  adet: { label: 'adet', step: 1, min: 1 },
  demet: { label: 'demet', step: 1, min: 1 },
  kasa: { label: 'kasa', step: 1, min: 1 },
  paket: { label: 'paket', step: 1, min: 1 },
} as const
export type Unit = keyof typeof UNITS

export const PAYMENT_METHODS = {
  cash: 'Kapıda Nakit',
  card_on_delivery: 'Kapıda Kredi Kartı',
} as const
export type PaymentMethod = keyof typeof PAYMENT_METHODS

export const DELIVERY_VEHICLES = {
  motor: 'Motor Kurye',
  car: 'Araçla Teslimat',
} as const
export type DeliveryVehicle = keyof typeof DELIVERY_VEHICLES

export const ORDER_STATUSES = {
  pending: 'Sipariş Alındı',
  confirmed: 'Onaylandı',
  preparing: 'Hazırlanıyor',
  on_the_way: 'Yolda',
  delivered: 'Teslim Edildi',
  cancelled: 'İptal Edildi',
} as const
export type OrderStatus = keyof typeof ORDER_STATUSES

// Takip ekranındaki adım sırası (iptal hariç)
export const ORDER_FLOW: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'on_the_way', 'delivered']

// Sipariş no: KM{yymmdd}-{rakamlar}. Tahmin edilebilir → takipte telefonun son 4 hanesi istenir (takip kodunda istenmez)
export const ORDER_NUMBER_PATTERN = /^KM\d{6}-\d{4,8}$/
export const isOrderNumber = (code: string) => ORDER_NUMBER_PATTERN.test(code.trim().toUpperCase())

export const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const

// Varsayılan teslimat mahalleleri — CMS'teki "Site Ayarları > Teslimat" alanından değiştirilebilir.
export const DEFAULT_NEIGHBORHOODS = [
  'Akyar',
  'Alibeyli',
  'Cumhuriyet',
  'Dervişli',
  'Esenevler',
  'Fakıuşağı',
  'Fatih',
  'Fevzi Çakmak',
  'Hamidiye',
  'İstiklal',
  'Karaçay',
  'Kazım Karabekir',
  'Mehmet Akif Ersoy',
  'Rauf Orbay',
  'Yeşilyurt',
  'Yunus Emre',
]

// Mağaza konumu (Osmaniye merkez) — CMS'ten güncellenir
export const DEFAULT_STORE_LOCATION = { lat: 37.0742, lng: 36.2478 }

// Ürün yoksa / eksikse ne yapalım?
export const SUBSTITUTION_PREFS = {
  call: 'Beni ara',
  similar: 'Benzerini getir',
  remove: 'Çıkar, tutardan düş',
} as const
export type SubstitutionPref = keyof typeof SUBSTITUTION_PREFS

export const DELIVERY_TYPES = {
  now: 'Hemen',
  scheduled: 'Randevulu',
} as const
export type DeliveryType = keyof typeof DELIVERY_TYPES

export const ISSUE_TYPES = {
  missing: 'Eksik ürün',
  spoiled: 'Çürük / ezik',
  wrong: 'Yanlış ürün',
  late: 'Geç geldi',
  other: 'Diğer',
} as const
export type IssueType = keyof typeof ISSUE_TYPES

// Tartılı ürünlerde kapıda tutar bu oranda değişebilir
export const WEIGHED_TOLERANCE_PERCENT = 10

// JS Date.getDay() sırası: 0 = Pazar
export const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'] as const
