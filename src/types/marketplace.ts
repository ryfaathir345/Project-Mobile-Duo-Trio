export type ThemePreference = 'light' | 'dark' | 'system';

export type UserRole = 'customer' | 'admin';

export type MenuCategory = 'Makanan' | 'Minuman' | 'Camilan';

export type RestaurantOperationalState =
  | 'open'
  | 'closed'
  | 'opening_soon'
  | 'temporarily_closed';

export interface OperatingHour {
  open: string; // Format "HH:mm" dalam WIB (Asia/Jakarta)
  close: string; // Format "HH:mm" dalam WIB (Asia/Jakarta)
}

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  imageUri: string;
  coverUri: string;
  area: 'Tlogomas' | 'Dinoyo' | 'Landungsari' | 'Jetis' | 'Sengkaling';
  address: string;
  latitude: number;
  longitude: number;
  rating: number;
  reviewCount: number;
  prepTimeRange: string;
  operatingHours: OperatingHour;
  isTemporarilyClosed?: boolean;
  tags: string[];
  isSimulatedLocation: true;
}

export interface FlashSaleInfo {
  slotHour: 8 | 15 | 21; // Jadwal flash sale: 08.00, 15.00, 21.00 WIB
  salePrice: number; // Integer Rupiah
  quotaTotal: number;
  quotaRemaining: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  category: MenuCategory;
  price: number; // Harga normal (integer Rupiah)
  promoPrice?: number; // Harga promo reguler jika ada (integer Rupiah)
  description: string;
  isSpicy: boolean;
  imageUri: string;
  rating: number;
  reviewCount: number;
  prepTime: string;
  calories: string;
  stock: number;
  keywords: string[]; // Digunakan untuk pencarian teks & visual fallback berbasis label/kategori
  dominantColorTag?: 'merah' | 'kuning' | 'hijau' | 'cokelat' | 'putih';
  flashSale?: FlashSaleInfo;
}

export interface CartItem {
  id: string; // menuItem.id
  restaurantId: string;
  name: string;
  unitPrice: number; // Harga efektif satuan saat ditambahkan (integer Rupiah)
  originalPrice: number; // Harga normal (integer Rupiah)
  qty: number;
  imageUri: string;
  prepTime: string;
  note?: string;
  spicyLevel?: number;
  isFlashSale?: boolean;
}

export type VoucherType = 'percent' | 'fixed' | 'free_shipping';

export interface Voucher {
  code: string;
  title: string;
  description: string;
  type: VoucherType;
  value: number; // percent: 1-100, fixed/free_shipping: integer Rupiah
  minPurchase: number; // integer Rupiah
  maxDiscount: number; // integer Rupiah
  validUntil: string; // ISO date string
  isActive: boolean;
  terms: string;
}

export interface DeliveryAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  area: 'Tlogomas' | 'Dinoyo' | 'Landungsari' | 'Jetis' | 'Sengkaling' | 'Lainnya';
  fullAddress: string;
  notes?: string;
  latitude: number;
  longitude: number;
  isDefault?: boolean;
  isSimulated?: boolean;
}

export type PaymentMethodId = 'bank_transfer' | 'ewallet' | 'qris' | 'cod';

export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'cod_due' | 'refunded';

export type OrderStatus =
  | 'pending_confirmation'
  | 'accepted'
  | 'preparing'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export interface OrderItemSnapshot {
  menuItemId: string;
  name: string;
  imageUri: string;
  unitPrice: number;
  originalPrice: number;
  qty: number;
  note?: string;
  spicyLevel?: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
  actor: 'customer' | 'admin' | 'system';
}

export interface Order {
  id: string; // e.g. "ORD-20261225-4821"
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  restaurantId: string;
  restaurantName: string;
  deliveryAddress: DeliveryAddress;
  distanceKm: number;
  items: OrderItemSnapshot[];
  orderNote?: string;
  voucherCode?: string;
  subtotalNormal: number; // Total harga normal sebelum promo/voucher
  subtotalEffective: number; // Total harga setelah promo item/flash sale
  promoDiscount: number; // subtotalNormal - subtotalEffective
  shippingFee: number; // Ongkos kirim estimasi (integer Rupiah)
  shippingDiscount: number; // Potongan ongkir dari voucher ONGKIR0
  serviceFee: number; // Biaya layanan (integer Rupiah)
  voucherDiscount: number; // Potongan voucher non-ongkir (integer Rupiah)
  totalPayment: number; // Total akhir yang harus dibayar (integer Rupiah)
  paymentMethod: PaymentMethodId;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: OrderStatusEvent[];
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  orderId?: string;
  type: 'order_status' | 'promo' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  orderId: string;
  menuItemId: string;
  restaurantId: string;
  userId: string;
  userName: string;
  rating: number; // 1..5
  comment: string;
  photoUri?: string;
  createdAt: string;
  updatedAt?: string;
}
