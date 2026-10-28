// Müşteri ve kurye hesapları AYRI koleksiyonlardır; uç noktalar asla karıştırılmaz.
import { api } from './client';
import type { Address, AuthResult, Courier, Customer, ID } from './types';

// ---- Müşteri ----
export const customerLogin = (email: string, password: string) =>
  api<AuthResult<Customer>>('/api/customers/login', { method: 'POST', body: { email: email.trim().toLowerCase(), password } });

export const customerRegister = (input: { name: string; email: string; password: string; phone: string; marketingConsent?: boolean }) =>
  api<{ doc: Customer }>('/api/customers', {
    method: 'POST',
    body: { ...input, email: input.email.trim().toLowerCase(), name: input.name.trim(), phone: input.phone.trim() },
  });

export const customerMe = (token: string) =>
  api<{ user: Customer | null }>('/api/customers/me', { token }).then((r) => r.user);

export const updateCustomer = (
  token: string,
  id: ID,
  data: Partial<Pick<Customer, 'name' | 'phone'>> & { addresses?: Address[]; favorites?: ID[] },
) => api<{ doc: Customer }>(`/api/customers/${id}`, { method: 'PATCH', token, body: data, query: { depth: 0 } }).then((r) => r.doc);

// ---- Kurye ----
export const courierLogin = (email: string, password: string) =>
  api<AuthResult<Courier>>('/api/couriers/login', { method: 'POST', body: { email: email.trim().toLowerCase(), password } });

export const courierMe = (token: string) => api<{ user: Courier | null }>('/api/couriers/me', { token }).then((r) => r.user);

export const sendCourierLocation = (
  token: string,
  body: { lat?: number; lng?: number; heading?: number | null; online: boolean },
) => api<{ ok: boolean }>('/api/couriers/location', { method: 'POST', token, body });
