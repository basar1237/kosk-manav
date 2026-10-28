import { api, where } from './client';
import type { CartItemInput, CheckoutInput, CheckoutResponse, ID, Order, Paginated, QuoteResponse, TrackingInfo } from './types';

export const fetchQuote = (
  body: { items: CartItemInput[]; couponCode?: string; forceCar?: boolean; phone?: string },
  token?: string | null,
) => api<QuoteResponse>('/api/orders/quote', { method: 'POST', body, token });

export const checkout = (body: CheckoutInput, token?: string | null) =>
  api<CheckoutResponse>('/api/orders/checkout', { method: 'POST', body, token, timeoutMs: 30000 });

export const trackOrder = (code: string) => api<TrackingInfo>(`/api/orders/track/${encodeURIComponent(code.trim().toUpperCase())}`);

// Token'a göre sunucu filtreler: müşteri → kendi siparişleri, kurye → kendisine atananlar
export const fetchMyOrders = (token: string, extra?: Record<string, string | number | boolean>) =>
  api<Paginated<Order>>('/api/orders', { token, query: { depth: 0, sort: '-createdAt', limit: 50, ...extra } }).then((r) => r.docs);

export const fetchCourierActiveOrders = (token: string) =>
  fetchMyOrders(token, where({ status: { not_in: 'delivered,cancelled' } }));

export const courierUpdateStatus = (token: string, orderId: ID, status: 'on_the_way' | 'delivered') =>
  api<{ ok: boolean; status: string }>('/api/orders/courier-update', { method: 'POST', token, body: { orderId, status } });
