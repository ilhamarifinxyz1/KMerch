import type { Order } from '../types/kmerch';

const HISTORY_KEY = 'kmerch_order_history_v1';
const MAX_ITEMS = 10;

export interface SavedOrderEntry {
  order_code: string;
  customer_name: string;
  total_amount_idr: number;
  pickup_date: string;
  pickup_time: string;
  cat_names: string[];
  created_at: string;
}

export function loadOrderHistory(): SavedOrderEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrderToHistory(order: Order) {
  try {
    const current = loadOrderHistory().filter((o) => o.order_code !== order.order_code);
    const entry: SavedOrderEntry = {
      order_code: order.order_code,
      customer_name: order.customer_name,
      total_amount_idr: order.total_amount_idr,
      pickup_date: order.pickup_date,
      pickup_time: order.pickup_time,
      cat_names: (order.items || []).map((it) => it.cat_name_snapshot),
      created_at: order.created_at || new Date().toISOString(),
    };
    const updated = [entry, ...current].slice(0, MAX_ITEMS);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function removeOrderFromHistory(orderCode: string) {
  try {
    const updated = loadOrderHistory().filter((o) => o.order_code !== orderCode);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}
