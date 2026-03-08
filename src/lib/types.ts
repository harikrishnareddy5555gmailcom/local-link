export type UserRole = 'ADMIN' | 'BUSINESS_OWNER' | 'DELIVERY_AGENT' | 'CUSTOMER';

export type OrderStatus =
  | 'ORDER_PLACED'
  | 'ACCEPTED_BY_BUSINESS'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Shop {
  id: string;
  name: string;
  logo_url?: string;
  category: string;
  owner_id: string;
  lat: number;
  lng: number;
  delivery_radius_km: number;
  postal_codes?: string[];
  opening_time: string;
  closing_time: string;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  category_id?: string | null;
  is_available: boolean;
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  customer_id: string;
  shop_id: string;
  status: OrderStatus;
  total: number;
  delivery_lat: number;
  delivery_lng: number;
  delivery_address: string;
  items: OrderItem[];
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
}

export interface Offer {
  id: string;
  shop_id?: string;
  title: string;
  type: 'percentage' | 'flat' | 'free_delivery';
  value: number;
  min_order: number;
  valid_from: string;
  valid_to: string;
  time_start?: string;
  time_end?: string;
  is_active: boolean;
}
