import type { Cat, CatListResponse, CreateOrderPayload, Order, StoreInfo } from '../types/kmerch';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const payload = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message || 'Terjadi kesalahan pada server.');
  }
  return payload.data;
}

export interface HealthData {
  status: string;
  service: string;
  db: string;
}

export function fetchHealth() {
  return apiFetch<HealthData>('/health');
}

export interface CatQueryParams {
  q?: string;
  breed?: string;
  status?: string;
  min_price?: number;
  max_price?: number;
  min_age?: number;
  max_age?: number;
  sort?: string;
}

export function fetchCats(params: CatQueryParams = {}) {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.breed && params.breed !== 'ALL') search.set('breed', params.breed);
  if (params.status && params.status !== 'ALL') search.set('status', params.status);
  if (params.min_price !== undefined) search.set('min_price', String(params.min_price));
  if (params.max_price !== undefined) search.set('max_price', String(params.max_price));
  if (params.min_age !== undefined) search.set('min_age', String(params.min_age));
  if (params.max_age !== undefined) search.set('max_age', String(params.max_age));
  if (params.sort && params.sort !== 'default') search.set('sort', params.sort);

  const qs = search.toString();
  return apiFetch<CatListResponse>(`/cats${qs ? `?${qs}` : ''}`);
}

export function fetchCatDetail(idOrSlug: string) {
  return apiFetch<Cat>(`/cats/${encodeURIComponent(idOrSlug)}`);
}

export function fetchStoreInfo() {
  return apiFetch<StoreInfo>('/store-info');
}

export function createOrder(payload: CreateOrderPayload) {
  return apiFetch<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchOrderByCode(orderCode: string) {
  return apiFetch<Order>(`/orders/${encodeURIComponent(orderCode)}`);
}

export function mockPayOrder(orderCode: string, action: 'settle' | 'expire' | 'cancel') {
  return apiFetch<Order>(`/orders/${encodeURIComponent(orderCode)}/mock-pay`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}
