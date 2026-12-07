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
