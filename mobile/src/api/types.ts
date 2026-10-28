// Payload CMS REST yanıtlarının mobilde kullanılan alt kümesi.
// Kaynak: web/src/collections/*, web/src/globals/SiteSettings.ts, web/src/endpoints/*
import type { DeliveryType, DeliveryVehicle, OrderStatus, PaymentMethod, SubstitutionPref, Unit } from '@shared/constants';
import type { AvailableSlot } from '@shared/schedule';
import type { Quote } from '@shared/pricing';

export type ID = number | string;

export type Media = {
  id: ID;
  alt?: string | null;
  url?: string | null;
  sizes?: {
    thumbnail?: { url?: string | null } | null;
    card?: { url?: string | null } | null;
    banner?: { url?: string | null } | null;
  } | null;
};

export type Paginated<T> = {
  docs: T[];
  totalDocs: number;
  limit: number;
  page?: number;
  totalPages: number;
  hasNextPage: boolean;
};

export type Category = {
  id: ID;
  name: string;
  slug?: string | null;
  emoji?: string | null;
  image?: Media | ID | null;
  description?: string | null;
  color?: string | null;
  sortOrder?: number | null;
};

export type Product = {
  id: ID;
  name: string;
  slug?: string | null;
  category: Category | ID;
  price: number;
  compareAtPrice?: number | null;
  unit: Unit;
  weightPerUnitKg?: number | null;
  origin?: string | null;
  emoji?: string | null;
  images?: (Media | ID)[] | null;
  description?: string | null;
  isSeasonal?: boolean | null;
  seasonMonths?: string[] | null;
  isFeatured?: boolean | null;
  badge?: string | null;
  bulkTiers?: { id?: string | null; minQty: number; unitPrice: number }[] | null;
  active?: boolean | null;
  inStock?: boolean | null;
  sortOrder?: number | null;
};

export type BannerPlacement = 'hero' | 'home_middle' | 'category_top' | 'cart' | 'app';

export type Banner = {
  id: ID;
  title: string;
  subtitle?: string | null;
  placement: BannerPlacement;
  image?: Media | ID | null;
  emoji?: string | null;
  ctaLabel?: string | null;
  link?: string | null;
  bgColor?: string | null;
  textColor?: string | null;
  sponsor?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  sortOrder?: number | null;
};

export type SiteSettings = {
  storeName?: string | null;
  announcement?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  address?: string | null;
  workingHours?: string | null;
  storeLat?: number | null;
  storeLng?: number | null;
  minOrderAmount?: number | null;
  freeDeliveryThreshold?: number | null;
  motorDeliveryFee?: number | null;
  carDeliveryFee?: number | null;
  carFreeDeliveryThreshold?: number | null;
  carWeightThresholdKg?: number | null;
  neighborhoods?: { id?: string | null; name: string }[] | null;
  avgDeliveryMinutes?: number | null;
  acceptingOrders?: boolean | null;
};

export type Address = {
  id?: string | null;
  title: string;
  neighborhood: string;
  address: string;
  directions?: string | null;
};

export type Customer = {
  id: ID;
  email: string;
  name: string;
  phone?: string | null;
  discountPercent?: number | null;
  marketingConsent?: boolean | null;
  addresses?: Address[] | null;
  favorites?: (ID | Product)[] | null;
  collection?: 'customers';
};

export type Courier = {
  id: ID;
  email: string;
  name: string;
  phone: string;
  vehicle?: DeliveryVehicle | null;
  plate?: string | null;
  isOnline?: boolean | null;
  lastLocation?: { lat?: number | null; lng?: number | null; heading?: number | null; updatedAt?: string | null } | null;
  collection?: 'couriers';
};

export type AuthResult<U> = { token: string; user: U; exp?: number; message?: string };

export type OrderItem = {
  id?: string | null;
  product?: ID | Product | null;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  bulkApplied?: boolean | null;
  isWeighed?: boolean | null;
  // Kapıda kesinleşen miktar / müşteri almadı
  deliveredQty?: number | null;
  removed?: boolean | null;
};

export type StatusHistoryEntry = { id?: string | null; status?: OrderStatus | null; at?: string | null };

export type Order = {
  id: ID;
  orderNumber: string;
  trackingCode: string;
  status: OrderStatus;
  courier?: ID | Courier | null;
  deliveryVehicle?: DeliveryVehicle | null;
  customerName: string;
  phone: string;
  email?: string | null;
  neighborhood: string;
  address: string;
  directions?: string | null;
  note?: string | null;
  items: OrderItem[];
  subtotal: number;
  discount?: number | null;
  discountLabel?: string | null;
  deliveryFee?: number | null;
  total: number;
  totalWeightKg?: number | null;
  paymentMethod: PaymentMethod;
  cashChangeFor?: number | null;
  finalTotal?: number | null;
  substitutionPref?: SubstitutionPref | null;
  deliveryType?: DeliveryType | null;
  slotDate?: string | null;
  slotLabel?: string | null;
  lat?: number | null;
  lng?: number | null;
  contactless?: boolean | null;
  dontRingBell?: boolean | null;
  statusHistory?: StatusHistoryEntry[] | null;
  createdAt: string;
  deliveredAt?: string | null;
};

export type CartItemInput = { productId: ID; quantity: number };

export type QuoteResponse = {
  quote: Quote;
  errors: string[];
  couponError: string | null;
  couponApplied?: boolean;
};

export type CheckoutInput = {
  items: CartItemInput[];
  couponCode?: string;
  forceCar?: boolean;
  customerName: string;
  phone: string;
  email?: string;
  neighborhood: string;
  address: string;
  directions?: string;
  note?: string;
  paymentMethod: PaymentMethod;
  source: 'app';
  substitutionPref: SubstitutionPref;
  deliveryType: DeliveryType;
  slotDate?: string;
  slotLabel?: string;
  lat: number | null;
  lng: number | null;
  cashChangeFor: number | null;
  contactless: boolean;
  dontRingBell: boolean;
  contractAccepted: boolean;
};

export type SlotInfo = { openNow: boolean; etaMinutes: number; slots: AvailableSlot[] };

export type CourierAdjustItem = { id: string; deliveredQty: number | null; removed: boolean };

export type CheckoutResponse = { orderNumber: string; trackingCode: string; total: number; id?: ID };

export type LatLng = { lat: number; lng: number };

export type TrackingInfo = {
  orderNumber: string;
  trackingCode: string;
  status: OrderStatus;
  statusHistory?: StatusHistoryEntry[] | null;
  deliveryVehicle?: DeliveryVehicle | null;
  neighborhood?: string | null;
  total: number;
  finalTotal?: number | null;
  hasWeighed?: boolean;
  paymentMethod: PaymentMethod;
  itemCount: number;
  deliveryType?: DeliveryType | null;
  slotDate?: string | null;
  slotLabel?: string | null;
  rated?: boolean;
  rating?: number | null;
  createdAt: string;
  deliveredAt?: string | null;
  estimatedMinutes?: number | null;
  store: { lat?: number | null; lng?: number | null; name?: string | null };
  courier: {
    name?: string | null;
    vehicle?: DeliveryVehicle | null;
    phone?: string | null;
    location?: (LatLng & { heading?: number | null; updatedAt?: string | null }) | null;
  } | null;
};
