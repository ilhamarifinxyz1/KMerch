import type { Cat, Order, StoreInfo } from '../types/kmerch';
import type { ApiResponse } from './api';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

const TOKEN_KEY = 'kmerch_admin_token';
const ADMIN_INFO_KEY = 'kmerch_admin_info';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
}

export interface AdminDashboardStats {
  available_cats: number;
  reserved_cats: number;
  sold_cats: number;
  pending_orders: number;
  ready_pickup_orders: number;
  completed_orders: number;
  total_revenue_idr: number;
}

export interface UpsertCatPayload {
  name: string;
  breed: string;
  age_months: number;
  gender: 'Jantan' | 'Betina';
  fur_color: string;
  temperament: string;
  health_vaccination: string;
  description: string;
  price_idr: number;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  primary_photo_url: string;
  gallery_urls: string[];
}

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredAdmin(): AdminUser | null {
  try {
    const raw = localStorage.getItem(ADMIN_INFO_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_INFO_KEY);
  } catch {
    // ignore
  }
}

async function adminFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });

  if (res.status === 401) {
    clearAdminSession();
    throw new Error('UNAUTHORIZED');
  }

  const payload = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message || 'Permintaan Admin gagal.');
  }
  return payload.data;
}

export async function adminLogin(email: string, password: string) {
  const res = await fetch(`${API_BASE_URL}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const payload = (await res.json()) as ApiResponse<{
    token: string;
    expires_in: number;
    admin: AdminUser;
  }>;
  if (!res.ok || !payload.success || !payload.data) {
    throw new Error(payload.error?.message || 'Email atau password salah.');
  }

  localStorage.setItem(TOKEN_KEY, payload.data.token);
  localStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(payload.data.admin));
  return payload.data;
}

export function fetchAdminDashboard() {
  return adminFetch<AdminDashboardStats>('/admin/dashboard');
}

export function fetchAdminCats() {
  return adminFetch<Cat[]>('/admin/cats');
}

export function createAdminCat(body: UpsertCatPayload) {
  return adminFetch<Cat>('/admin/cats', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateAdminCat(id: string, body: UpsertCatPayload) {
  return adminFetch<Cat>(`/admin/cats/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function deleteAdminCat(id: string) {
  return adminFetch<{ deleted: string }>(`/admin/cats/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadAdminPhoto(file: File): Promise<string> {
  const token = getAdminToken();
  const form = new FormData();
  form.append('file', file);

  const res = await fetch(`${API_BASE_URL}/admin/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });

  if (res.status === 401) {
    clearAdminSession();
    throw new Error('UNAUTHORIZED');
  }

  const payload = (await res.json()) as ApiResponse<{ url: string }>;
  if (!res.ok || !payload.success || !payload.data) {
    throw new Error(payload.error?.message || 'Gagal mengunggah foto.');
  }
  return payload.data.url;
}

export function fetchAdminOrders(status = 'ALL', q = '') {
  const sp = new URLSearchParams();
  if (status && status !== 'ALL') sp.set('status', status);
  if (q.trim()) sp.set('q', q.trim());
  const qs = sp.toString();
  return adminFetch<Order[]>(`/admin/orders${qs ? `?${qs}` : ''}`);
}

export function confirmOrderPickup(orderId: string) {
  return adminFetch<{ status: string }>(`/admin/orders/${encodeURIComponent(orderId)}/pickup`, {
    method: 'PATCH',
  });
}

export function cancelAdminOrder(orderId: string) {
  return adminFetch<{ status: string }>(`/admin/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'PATCH',
  });
}

export function updateAdminStoreInfo(body: Omit<StoreInfo, 'pickup_times'>) {
  return adminFetch<StoreInfo>('/admin/store-info', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}
