import { api, where } from './client';
import type { IssueType } from '@shared/constants';

import type { CartItemInput, CheckoutInput, CheckoutResponse, CourierAdjustItem, ID, Order, Paginated, QuoteResponse, SlotInfo, TrackingInfo } from './types';

export const fetchQuote = (
  body: { items: CartItemInput[]; couponCode?: string; forceCar?: boolean; phone?: string },
  token?: string | null,
) => api<QuoteResponse>('/api/orders/quote', { method: 'POST', body, token });

export const checkout = (body: CheckoutInput, token?: string | null) =>
  api<CheckoutResponse>('/api/orders/checkout', { method: 'POST', body, token, timeoutMs: 30000 });

// Takip kodu tek başına yeter; sipariş no ile takipte telefonun son 4 hanesi istenir (yanıtta trackingCode döner)
export const trackOrder = (code: string, phoneLast4?: string) =>
  api<TrackingInfo>(`/api/orders/track/${encodeURIComponent(code.trim().toUpperCase())}`, { query: { phone: phoneLast4 || undefined } });

// Token'a göre sunucu filtreler: müşteri → kendi siparişleri, kurye → kendisine atananlar
export const fetchMyOrders = (token: string, extra?: Record<string, string | number | boolean>) =>
  api<Paginated<Order>>('/api/orders', { token, query: { depth: 0, sort: '-createdAt', limit: 50, ...extra } }).then((r) => r.docs);

// Tekrar sipariş için ürünler dolu (depth=1) gelir; pasif ürünler sadece id olarak döner
export const fetchOrder = (token: string, id: ID) => api<Order>(`/api/orders/${id}`, { token, query: { depth: 1 } });

export const fetchCourierActiveOrders = (token: string) =>
  fetchMyOrders(token, where({ status: { not_in: 'delivered,cancelled' } }));

export const courierUpdateStatus = (token: string, orderId: ID, status: 'on_the_way' | 'delivered') =>
  api<{ ok: boolean; status: string }>('/api/orders/courier-update', { method: 'POST', token, body: { orderId, status } });

// Şu an açık mıyız + bugün/yarın randevu aralıkları
export const fetchSlots = () => api<SlotInfo>('/api/orders/slots');

// Kapıda düzenleme: gerçek miktar / "almadı" → kesin tutar
export const courierAdjust = (token: string, orderId: ID, items: CourierAdjustItem[]) =>
  api<{ ok: boolean; finalTotal: number }>('/api/orders/courier-adjust', { method: 'POST', token, body: { orderId, items } });

// Teslim sonrası puan + sorun bildirimi (telefonun son 4 hanesiyle doğrulanır)
export const rateOrder = (body: { trackingCode: string; phoneLast4: string; rating: number; comment?: string; issueType?: IssueType; issueNote?: string }) =>
  api<{ ok: boolean }>('/api/orders/rate', { method: 'POST', body });
