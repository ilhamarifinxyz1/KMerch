export type CatStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';

export interface Cat {
  id: string;
  name: string;
  slug: string;
  breed: string;
  age_months: number;
  gender: 'Jantan' | 'Betina';
  fur_color: string;
  temperament: string;
  health_vaccination: string;
  description: string;
  price_idr: number;
  status: CatStatus;
  reserved_until?: string | null;
  primary_photo_url: string;
  gallery_urls: string[];
  created_at: string;
  updated_at: string;
}

export interface CatListResponse {
  cats: Cat[];
  breeds: string[];
  total: number;
}

export interface StoreInfo {
  store_name: string;
  address: string;
  operating_hours: string;
  whatsapp_number: string;
  pickup_instructions: string;
  pickup_times: string[];
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID_READY_FOR_PICKUP'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface OrderItem {
  id: string;
  cat_id: string;
  cat_name_snapshot: string;
  cat_breed_snapshot: string;
  price_idr_snapshot: number;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_whatsapp: string;
  customer_email?: string;
  pickup_date: string;
  pickup_time: string;
  total_amount_idr: number;
  status: OrderStatus;
  payment_mode?: 'midtrans' | 'mock';
  midtrans_snap_token?: string;
  midtrans_redirect_url?: string;
  midtrans_transaction_id?: string;
  midtrans_payment_type?: string;
  expires_at: string;
  paid_at?: string | null;
  picked_up_at?: string | null;
  notes?: string;
  created_at: string;
  items: OrderItem[];
  store_info?: StoreInfo;
}

export interface CreateOrderPayload {
  cat_ids: string[];
  customer_name: string;
  customer_whatsapp: string;
  customer_email?: string;
  pickup_date: string;
  pickup_time: string;
  notes?: string;
}
