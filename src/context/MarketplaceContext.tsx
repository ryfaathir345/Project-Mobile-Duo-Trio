import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  INITIAL_ADDRESSES,
  INITIAL_MENU_ITEMS,
  INITIAL_RESTAURANTS,
  INITIAL_VOUCHERS,
} from '@/data/marketplaceData';
import { useAuth } from '@/context/AuthContext';
import { calculateDistanceKm, estimateShippingFee } from '@/lib/geo';
import {
  calculateCheckoutBreakdown,
  evaluateVoucher,
  formatRupiah,
  SERVICE_FEE_IDR,
} from '@/lib/pricing';
import type { CheckoutBreakdown } from '@/lib/pricing';
import { getStorageJson, setStorageJson } from '@/lib/storage';
import {
  getEffectiveMenuPrice,
  getRestaurantOperationalStatus,
} from '@/lib/time';
import { supabase } from '@/lib/supabase';
import {
  addCloudFavorite,
  deleteCloudAddress,
  deleteCloudReview,
  fetchCloudAddresses,
  fetchCloudFavoriteIds,
  fetchCloudNotifications,
  fetchCloudOrders,
  fetchCloudReviews,
  insertCloudNotification,
  insertCloudOrder,
  insertCloudReview,
  markAllCloudNotificationsRead,
  markCloudNotificationRead,
  removeCloudFavorite,
  updateCloudOrderStatus,
  updateCloudReview,
  upsertCloudAddress,
} from '@/services/marketplaceCloudService';
import { sendOrderStatusNotification } from '@/services/notificationService';
import type {
  AppNotification,
  CartItem,
  DeliveryAddress,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethodId,
  PaymentStatus,
  Restaurant,
  Review,
  Voucher,
} from '@/types/marketplace';

const STORAGE_KEYS = {
  cart: 'mp_cart_v2',
  favorites: 'mp_favorites_v2',
  addresses: 'mp_addresses_v2',
  selectedAddressId: 'mp_selected_address_v2',
  orders: 'mp_orders_v2',
  notifications: 'mp_notifications_v2',
  reviews: 'mp_reviews_v2',
  notifEnabled: 'mp_notif_enabled_v2',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_confirmation: 'Menunggu konfirmasi',
  accepted: 'Pesanan diterima',
  preparing: 'Sedang disiapkan',
  delivering: 'Dalam pengiriman',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_confirmation: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['delivering', 'cancelled'],
  delivering: ['completed'],
  completed: [],
  cancelled: [],
};

export function isOrderOverdue(order: Order, now: Date = new Date()): boolean {
  if (order.status === 'completed' || order.status === 'cancelled') return false;
  const updatedMs = new Date(order.updatedAt).getTime();
  if (Number.isNaN(updatedMs)) return false;
  const elapsedMin = (now.getTime() - updatedMs) / 60000;
  if (order.status === 'pending_confirmation') return elapsedMin >= 10;
  if (order.status === 'accepted' || order.status === 'preparing') return elapsedMin >= 20;
  if (order.status === 'delivering') return elapsedMin >= 40;
  return false;
}

export function getOrderOverdueMinutes(order: Order, now: Date = new Date()): number {
  const updatedMs = new Date(order.updatedAt).getTime();
  if (Number.isNaN(updatedMs)) return 0;
  return Math.max(0, Math.floor((now.getTime() - updatedMs) / 60000));
}

export interface AddToCartResult {
  ok: boolean;
  reason?:
    | 'restaurant_closed'
    | 'out_of_stock'
    | 'different_restaurant'
    | 'not_found';
  message?: string;
  existingRestaurantName?: string;
}

export interface CreateOrderResult {
  ok: boolean;
  order?: Order;
  error?: string;
}

interface MarketplaceContextValue {
  isHydrated: boolean;
  now: Date;
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  vouchers: Voucher[];
  cart: CartItem[];
  cartRestaurant: Restaurant | null;
  cartCount: number;
  cartSubtotal: number;
  favoriteIds: string[];
  addresses: DeliveryAddress[];
  selectedAddress: DeliveryAddress | null;
  selectedVoucherCode: string | null;
  selectedVoucher: Voucher | null;
  orders: Order[];
  userOrders: Order[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  reviews: Review[];
  notificationsEnabled: boolean;
  // Data Source status
  isUsingSupabaseMenus: boolean;
  // Helpers
  getRestaurantById: (id: string) => Restaurant | undefined;
  getMenuItemById: (id: string) => MenuItem | undefined;
  getCartQty: (menuItemId: string) => number;
  getShippingForRestaurant: (restaurantId: string) => {
    distanceKm: number;
    shippingFee: number;
  };
  getCheckoutBreakdown: () => CheckoutBreakdown;
  getReviewsForMenuItem: (menuItemId: string) => Review[];
  getReviewsForRestaurant: (restaurantId: string) => Review[];
  getUserReviewForOrderItem: (orderId: string, menuItemId: string) => Review | undefined;
  // Actions: Cart
  addToCart: (
    item: MenuItem,
    qty?: number,
    options?: { note?: string; spicyLevel?: number }
  ) => AddToCartResult;
  replaceCartWithItem: (
    item: MenuItem,
    qty?: number,
    options?: { note?: string; spicyLevel?: number }
  ) => AddToCartResult;
  incrementCartItem: (menuItemId: string) => AddToCartResult;
  decrementCartItem: (menuItemId: string) => void;
  removeFromCart: (menuItemId: string) => void;
  updateCartItemNote: (menuItemId: string, note: string) => void;
  clearCart: () => void;
  // Actions: Favorites
  toggleFavorite: (menuItemId: string) => void;
  isFavorite: (menuItemId: string) => boolean;
  // Actions: Addresses
  selectAddress: (addressId: string) => void;
  addAddress: (address: Omit<DeliveryAddress, 'id'>) => DeliveryAddress;
  updateAddress: (id: string, patch: Partial<Omit<DeliveryAddress, 'id'>>) => void;
  deleteAddress: (id: string) => void;
  // Actions: Vouchers
  applyVoucherCode: (code: string) => { ok: boolean; message: string };
  clearVoucher: () => void;
  // Actions: Orders
  createOrder: (params: {
    paymentMethod: PaymentMethodId;
    orderNote?: string;
    customerName?: string;
    customerPhone?: string;
  }) => Promise<CreateOrderResult>;
  updateOrderStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    actor: 'customer' | 'admin' | 'system',
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  reorderFromOrder: (order: Order) => AddToCartResult;
  // Actions: Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  // Actions: Reviews
  addReview: (params: {
    orderId: string;
    menuItemId: string;
    restaurantId: string;
    rating: number;
    comment: string;
    photoUri?: string;
  }) => { ok: boolean; error?: string };
  updateReview: (
    reviewId: string,
    patch: { rating?: number; comment?: string; photoUri?: string }
  ) => void;
  deleteReview: (reviewId: string) => void;
  // Refresh
  refreshCatalog: () => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | undefined>(undefined);

function parsePrepMinutes(prepTime?: string): number {
  if (!prepTime) return 15;
  const matches = prepTime.match(/\d+/g);
  if (!matches || matches.length === 0) return 15;
  const val = parseInt(matches[matches.length - 1], 10);
  return Number.isFinite(val) && val > 0 ? val : 15;
}

function generateOrderId(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${y}${m}${d}-${rand}`;
}

function buildStatusNotificationCopy(order: Order, status: OrderStatus): {
  title: string;
  body: string;
} {
  switch (status) {
    case 'pending_confirmation':
      return {
        title: 'Pesanan berhasil dibuat',
        body: `Pesanan ${order.id} di ${order.restaurantName} menunggu konfirmasi restoran.`,
      };
    case 'accepted':
      return {
        title: 'Restoran menerima pesanan',
        body: `${order.restaurantName} telah menerima pesanan ${order.id}.`,
      };
    case 'preparing':
      return {
        title: 'Makanan sedang disiapkan',
        body: `Dapur ${order.restaurantName} sedang menyiapkan pesanan ${order.id} (±${order.estimatedMinutes} mnt).`,
      };
    case 'delivering':
      return {
        title: 'Pesanan sedang diantar',
        body: `Pesanan ${order.id} sedang dalam perjalanan menuju ${order.deliveryAddress.label}.`,
      };
    case 'completed':
      return {
        title: 'Pesanan telah selesai',
        body: `Pesanan ${order.id} selesai. Yuk berikan rating & ulasan untuk makananmu!`,
      };
    case 'cancelled':
      return {
        title: 'Pesanan dibatalkan',
        body: `Pesanan ${order.id} dari ${order.restaurantName} telah dibatalkan.`,
      };
  }
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const userKeySuffix = user?.id ?? 'guest';

  const [isHydrated, setIsHydrated] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [baseRestaurants] = useState<Restaurant[]>(INITIAL_RESTAURANTS);
  const [baseMenuItems, setBaseMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [isUsingSupabaseMenus, setIsUsingSupabaseMenus] = useState(false);
  const [vouchers] = useState<Voucher[]>(INITIAL_VOUCHERS);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(INITIAL_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(INITIAL_ADDRESSES[0].id);
  const [selectedVoucherCode, setSelectedVoucherCode] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notificationsEnabled, setNotificationsEnabledState] = useState<boolean>(true);

  // Clock tick global 30 detik (status restoran & auto-progress pesanan).
  // Countdown detik Flash Sale memakai timer lokal terpisah agar aplikasi tidak re-render tiap detik.
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Rehidrasi data lokal dari penyimpanan persisten
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [
        storedCart,
        storedFavs,
        storedAddresses,
        storedAddrId,
        storedOrders,
        storedNotifs,
        storedReviews,
        storedNotifEnabled,
      ] = await Promise.all([
        getStorageJson<CartItem[]>(STORAGE_KEYS.cart, []),
        getStorageJson<string[]>(`${STORAGE_KEYS.favorites}_${userKeySuffix}`, []),
        getStorageJson<DeliveryAddress[]>(`${STORAGE_KEYS.addresses}_${userKeySuffix}`, INITIAL_ADDRESSES),
        getStorageJson<string | null>(`${STORAGE_KEYS.selectedAddressId}_${userKeySuffix}`, INITIAL_ADDRESSES[0].id),
        getStorageJson<Order[]>(STORAGE_KEYS.orders, []),
        getStorageJson<AppNotification[]>(STORAGE_KEYS.notifications, []),
        getStorageJson<Review[]>(STORAGE_KEYS.reviews, []),
        getStorageJson<boolean>(STORAGE_KEYS.notifEnabled, true),
      ]);

      if (!active) return;
      setCart(Array.isArray(storedCart) ? storedCart : []);
      setFavoriteIds(Array.isArray(storedFavs) ? storedFavs : []);
      const validAddresses =
        Array.isArray(storedAddresses) && storedAddresses.length > 0
          ? storedAddresses
          : INITIAL_ADDRESSES;
      setAddresses(validAddresses);
      setSelectedAddressId(
        storedAddrId && validAddresses.some((a) => a.id === storedAddrId)
          ? storedAddrId
          : validAddresses[0].id
      );
      setOrders(Array.isArray(storedOrders) ? storedOrders : []);
      setNotifications(Array.isArray(storedNotifs) ? storedNotifs : []);
      setReviews(Array.isArray(storedReviews) ? storedReviews : []);
      setNotificationsEnabledState(storedNotifEnabled !== false);
      setIsHydrated(true);
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [userKeySuffix]);

  // Coba sinkronisasi menu dari Supabase jika tabel `menus` tersedia (non-blocking)
  const refreshCatalog = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('menus')
        .select('*')
        .order('created_at', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        // Gabungkan metadata lokal marketplace dengan data menu Supabase
        setIsUsingSupabaseMenus(true);
        const mappedFromDb: MenuItem[] = data.map((row: any, idx: number) => {
          const fallbackMatch = INITIAL_MENU_ITEMS.find(
            (m) => m.name.toLowerCase() === String(row.name ?? '').toLowerCase()
          );
          const rest = INITIAL_RESTAURANTS[idx % 4];
          return {
            id: String(row.id),
            restaurantId: row.restaurant_id || fallbackMatch?.restaurantId || rest.id,
            name: String(row.name),
            category:
              row.category === 'Minuman' || row.category === 'Camilan' || row.category === 'Makanan'
                ? row.category
                : 'Makanan',
            price: Math.round(Number(row.price) || fallbackMatch?.price || 15000),
            promoPrice: row.promo_price ? Math.round(Number(row.promo_price)) : fallbackMatch?.promoPrice,
            description:
              row.description ||
              fallbackMatch?.description ||
              'Menu pilihan dari katalog database.',
            isSpicy: Boolean(row.is_spicy ?? fallbackMatch?.isSpicy),
            imageUri: row.image_uri || fallbackMatch?.imageUri || INITIAL_MENU_ITEMS[0].imageUri,
            rating: Number(row.rating) || fallbackMatch?.rating || 4.7,
            reviewCount: Number(row.review_count) || fallbackMatch?.reviewCount || 12,
            prepTime: row.prep_time || fallbackMatch?.prepTime || '12 mnt',
            calories: row.calories || fallbackMatch?.calories || '250 kkal',
            stock: Number.isFinite(Number(row.stock)) ? Number(row.stock) : 20,
            keywords: fallbackMatch?.keywords ?? String(row.name).toLowerCase().split(/\s+/),
            dominantColorTag: fallbackMatch?.dominantColorTag,
            flashSale: fallbackMatch?.flashSale,
          };
        });
        setBaseMenuItems(mappedFromDb);
        return;
      }
      setIsUsingSupabaseMenus(false);
    } catch {
      setIsUsingSupabaseMenus(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Sinkronisasi seluruh entitas marketplace dari Supabase saat user login / berubah
  useEffect(() => {
    if (!isHydrated || !user?.id) return;
    let active = true;
    const uid = user.id;

    async function syncFromCloud() {
      const [cloudAddrs, cloudFavs, cloudOrders, cloudNotifs, cloudReviews] =
        await Promise.all([
          fetchCloudAddresses(uid),
          fetchCloudFavoriteIds(uid),
          fetchCloudOrders(),
          fetchCloudNotifications(uid),
          fetchCloudReviews(),
        ]);

      if (!active) return;

      if (cloudAddrs && cloudAddrs.length > 0) {
        setAddresses(cloudAddrs);
        setSelectedAddressId((prev) =>
          cloudAddrs.some((a) => a.id === prev) ? prev : cloudAddrs[0].id
        );
      }
      if (cloudFavs) {
        setFavoriteIds(cloudFavs);
      }
      if (cloudOrders) {
        setOrders((localOrders) => {
          const cloudIds = new Set(cloudOrders.map((o) => o.id));
          const unsynced = localOrders.filter(
            (o) => !cloudIds.has(o.id) && (o.userId === uid || o.userId === 'guest')
          );
          for (const uo of unsynced) {
            void insertCloudOrder({ ...uo, userId: uid });
          }
          return [...unsynced.map((uo) => ({ ...uo, userId: uid })), ...cloudOrders];
        });
      }
      if (cloudNotifs) {
        setNotifications(cloudNotifs);
      }
      if (cloudReviews) {
        setReviews((localReviews) => {
          const cloudRevIds = new Set(cloudReviews.map((r) => r.id));
          const unsyncedRevs = localReviews.filter(
            (r) => !cloudRevIds.has(r.id) && (r.userId === uid || r.userId === 'guest')
          );
          for (const ur of unsyncedRevs) {
            void insertCloudReview({ ...ur, userId: uid });
          }
          return [
            ...unsyncedRevs.map((ur) => ({ ...ur, userId: uid })),
            ...cloudReviews,
          ];
        });
      }
    }

    void syncFromCloud();
    return () => {
      active = false;
    };
  }, [isHydrated, user?.id]);

  // Persistensi otomatis
  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(STORAGE_KEYS.cart, cart);
  }, [cart, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(`${STORAGE_KEYS.favorites}_${userKeySuffix}`, favoriteIds);
  }, [favoriteIds, isHydrated, userKeySuffix]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(`${STORAGE_KEYS.addresses}_${userKeySuffix}`, addresses);
  }, [addresses, isHydrated, userKeySuffix]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(`${STORAGE_KEYS.selectedAddressId}_${userKeySuffix}`, selectedAddressId);
  }, [selectedAddressId, isHydrated, userKeySuffix]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(STORAGE_KEYS.orders, orders);
  }, [orders, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(STORAGE_KEYS.notifications, notifications);
  }, [notifications, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(STORAGE_KEYS.reviews, reviews);
  }, [reviews, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    void setStorageJson(STORAGE_KEYS.notifEnabled, notificationsEnabled);
  }, [notificationsEnabled, isHydrated]);

  // Hitung ulang rating menu & restoran berdasarkan ulasan terbaru
  const menuItems = useMemo(() => {
    if (reviews.length === 0) return baseMenuItems;
    return baseMenuItems.map((item) => {
      const itemReviews = reviews.filter((r) => r.menuItemId === item.id);
      if (itemReviews.length === 0) return item;
      const baseTotalScore = item.rating * item.reviewCount;
      const addedScore = itemReviews.reduce((s, r) => s + r.rating, 0);
      const totalCount = item.reviewCount + itemReviews.length;
      const avg = Math.round(((baseTotalScore + addedScore) / totalCount) * 10) / 10;
      return {
        ...item,
        rating: avg,
        reviewCount: totalCount,
      };
    });
  }, [baseMenuItems, reviews]);

  const restaurants = useMemo(() => {
    if (reviews.length === 0) return baseRestaurants;
    return baseRestaurants.map((rest) => {
      const restReviews = reviews.filter((r) => r.restaurantId === rest.id);
      if (restReviews.length === 0) return rest;
      const baseTotalScore = rest.rating * rest.reviewCount;
      const addedScore = restReviews.reduce((s, r) => s + r.rating, 0);
      const totalCount = rest.reviewCount + restReviews.length;
      const avg = Math.round(((baseTotalScore + addedScore) / totalCount) * 10) / 10;
      return {
        ...rest,
        rating: avg,
        reviewCount: totalCount,
      };
    });
  }, [baseRestaurants, reviews]);

  const getRestaurantById = useCallback(
    (id: string) => restaurants.find((r) => r.id === id),
    [restaurants]
  );

  const getMenuItemById = useCallback(
    (id: string) => menuItems.find((m) => m.id === id),
    [menuItems]
  );

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? addresses[0] ?? null,
    [addresses, selectedAddressId]
  );

  const getShippingForRestaurant = useCallback(
    (restaurantId: string) => {
      const rest = restaurants.find((r) => r.id === restaurantId);
      if (!rest || !selectedAddress) {
        return { distanceKm: 1.0, shippingFee: 5000 };
      }
      const distanceKm = calculateDistanceKm(
        rest.latitude,
        rest.longitude,
        selectedAddress.latitude,
        selectedAddress.longitude
      );
      const shippingFee = estimateShippingFee(distanceKm);
      return { distanceKm, shippingFee };
    },
    [restaurants, selectedAddress]
  );

  const cartRestaurant = useMemo(() => {
    if (cart.length === 0) return null;
    return restaurants.find((r) => r.id === cart[0].restaurantId) ?? null;
  }, [cart, restaurants]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Math.round(item.unitPrice) * item.qty, 0),
    [cart]
  );

  const selectedVoucher = useMemo(
    () => vouchers.find((v) => v.code === selectedVoucherCode) ?? null,
    [vouchers, selectedVoucherCode]
  );

  const getCheckoutBreakdown = useCallback((): CheckoutBreakdown => {
    const shippingFee = cartRestaurant
      ? getShippingForRestaurant(cartRestaurant.id).shippingFee
      : 0;
    return calculateCheckoutBreakdown(
      cart,
      shippingFee,
      selectedVoucher,
      SERVICE_FEE_IDR,
      now
    );
  }, [cart, cartRestaurant, getShippingForRestaurant, selectedVoucher, now]);

  const getCartQty = useCallback(
    (menuItemId: string) => cart.find((c) => c.id === menuItemId)?.qty ?? 0,
    [cart]
  );

  const buildCartItem = useCallback(
    (
      item: MenuItem,
      qty: number,
      options?: { note?: string; spicyLevel?: number }
    ): CartItem => {
      const pricing = getEffectiveMenuPrice(item, now);
      return {
        id: item.id,
        restaurantId: item.restaurantId,
        name: item.name,
        unitPrice: pricing.effectivePrice,
        originalPrice: Math.round(item.price),
        qty,
        imageUri: item.imageUri,
        prepTime: item.prepTime,
        note: options?.note,
        spicyLevel: options?.spicyLevel,
        isFlashSale: pricing.isFlashSale,
      };
    },
    [now]
  );

  const addToCart = useCallback(
    (
      item: MenuItem,
      qty: number = 1,
      options?: { note?: string; spicyLevel?: number }
    ): AddToCartResult => {
      const rest = restaurants.find((r) => r.id === item.restaurantId);
      if (!rest) {
        return { ok: false, reason: 'not_found', message: 'Restoran tidak ditemukan.' };
      }

      const statusInfo = getRestaurantOperationalStatus(
        rest.operatingHours,
        rest.isTemporarilyClosed,
        now
      );
      if (!statusInfo.canOrder) {
        return {
          ok: false,
          reason: 'restaurant_closed',
          message: `${rest.name} sedang ${statusInfo.label.toLowerCase()} (${statusInfo.sublabel}). Anda tetap bisa melihat katalog.`,
        };
      }

      const safeQty = Math.max(1, Math.floor(qty));
      const existingInCart = cart.find((c) => c.id === item.id);
      const nextQty = (existingInCart?.qty ?? 0) + safeQty;

      if (item.stock <= 0 || nextQty > item.stock) {
        return {
          ok: false,
          reason: 'out_of_stock',
          message: `Stok ${item.name} tidak mencukupi (tersisa ${item.stock}).`,
        };
      }

      if (cart.length > 0 && cart[0].restaurantId !== item.restaurantId) {
        const existingRest = restaurants.find((r) => r.id === cart[0].restaurantId);
        return {
          ok: false,
          reason: 'different_restaurant',
          existingRestaurantName: existingRest?.name ?? 'restoran lain',
          message: `Keranjang berisi pesanan dari ${existingRest?.name ?? 'restoran lain'}. Satu pesanan hanya mendukung 1 restoran.`,
        };
      }

      const pricing = getEffectiveMenuPrice(item, now);
      setCart((prev) => {
        const existing = prev.find((c) => c.id === item.id);
        if (existing) {
          return prev.map((c) =>
            c.id === item.id
              ? {
                  ...c,
                  qty: Math.min(item.stock, c.qty + safeQty),
                  unitPrice: pricing.effectivePrice,
                  originalPrice: Math.round(item.price),
                  isFlashSale: pricing.isFlashSale,
                  note: options?.note !== undefined ? options.note : c.note,
                  spicyLevel:
                    options?.spicyLevel !== undefined ? options.spicyLevel : c.spicyLevel,
                }
              : c
          );
        }
        return [...prev, buildCartItem(item, safeQty, options)];
      });

      return { ok: true };
    },
    [buildCartItem, cart, now, restaurants]
  );

  const replaceCartWithItem = useCallback(
    (
      item: MenuItem,
      qty: number = 1,
      options?: { note?: string; spicyLevel?: number }
    ): AddToCartResult => {
      const rest = restaurants.find((r) => r.id === item.restaurantId);
      if (!rest) {
        return { ok: false, reason: 'not_found', message: 'Restoran tidak ditemukan.' };
      }
      const statusInfo = getRestaurantOperationalStatus(
        rest.operatingHours,
        rest.isTemporarilyClosed,
        now
      );
      if (!statusInfo.canOrder) {
        return {
          ok: false,
          reason: 'restaurant_closed',
          message: `${rest.name} sedang ${statusInfo.label.toLowerCase()}.`,
        };
      }
      const safeQty = Math.max(1, Math.min(item.stock, Math.floor(qty)));
      if (item.stock <= 0) {
        return { ok: false, reason: 'out_of_stock', message: 'Stok habis.' };
      }
      setSelectedVoucherCode(null);
      setCart([buildCartItem(item, safeQty, options)]);
      return { ok: true };
    },
    [buildCartItem, now, restaurants]
  );

  const incrementCartItem = useCallback(
    (menuItemId: string): AddToCartResult => {
      const item = menuItems.find((m) => m.id === menuItemId);
      if (!item) {
        return { ok: false, reason: 'not_found', message: 'Menu tidak ditemukan.' };
      }
      return addToCart(item, 1);
    },
    [addToCart, menuItems]
  );

  const decrementCartItem = useCallback((menuItemId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === menuItemId);
      if (!existing) return prev;
      if (existing.qty <= 1) {
        return prev.filter((c) => c.id !== menuItemId);
      }
      return prev.map((c) =>
        c.id === menuItemId ? { ...c, qty: c.qty - 1 } : c
      );
    });
  }, []);

  const removeFromCart = useCallback((menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== menuItemId));
  }, []);

  const updateCartItemNote = useCallback((menuItemId: string, note: string) => {
    setCart((prev) =>
      prev.map((c) => (c.id === menuItemId ? { ...c, note } : c))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedVoucherCode(null);
  }, []);

  // Favorites
  const toggleFavorite = useCallback(
    (menuItemId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(menuItemId);
        if (user?.id) {
          if (exists) {
            void removeCloudFavorite(user.id, menuItemId);
          } else {
            void addCloudFavorite(user.id, menuItemId);
          }
        }
        return exists
          ? prev.filter((id) => id !== menuItemId)
          : [menuItemId, ...prev];
      });
    },
    [user?.id]
  );

  const isFavorite = useCallback(
    (menuItemId: string) => favoriteIds.includes(menuItemId),
    [favoriteIds]
  );

  // Addresses
  const selectAddress = useCallback((addressId: string) => {
    setSelectedAddressId(addressId);
  }, []);

  const addAddress = useCallback(
    (address: Omit<DeliveryAddress, 'id'>): DeliveryAddress => {
      const newAddr: DeliveryAddress = {
        ...address,
        id: `addr-${Date.now()}`,
        isSimulated: address.isSimulated ?? true,
      };
      setAddresses((prev) => [newAddr, ...prev]);
      setSelectedAddressId(newAddr.id);
      if (user?.id) {
        void upsertCloudAddress(user.id, newAddr);
      }
      return newAddr;
    },
    [user?.id]
  );

  const updateAddress = useCallback(
    (id: string, patch: Partial<Omit<DeliveryAddress, 'id'>>) => {
      setAddresses((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          const updated = { ...a, ...patch };
          if (user?.id) {
            void upsertCloudAddress(user.id, updated);
          }
          return updated;
        })
      );
    },
    [user?.id]
  );

  const deleteAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => {
        if (prev.length <= 1) return prev; // Minimal 1 alamat tetap tersimpan
        const next = prev.filter((a) => a.id !== id);
        if (selectedAddressId === id) {
          setSelectedAddressId(next[0].id);
        }
        if (user?.id) {
          void deleteCloudAddress(user.id, id);
        }
        return next;
      });
    },
    [selectedAddressId, user?.id]
  );

  // Vouchers
  const applyVoucherCode = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        return { ok: false, message: 'Masukkan kode voucher terlebih dahulu.' };
      }
      const found = vouchers.find((v) => v.code.toUpperCase() === code);
      if (!found) {
        return { ok: false, message: `Kode voucher "${code}" tidak ditemukan.` };
      }
      const shippingFee = cartRestaurant
        ? getShippingForRestaurant(cartRestaurant.id).shippingFee
        : 0;
      const evalResult = evaluateVoucher(found, cartSubtotal, shippingFee, now);
      if (!evalResult.isValid) {
        return {
          ok: false,
          message: evalResult.reason ?? 'Voucher tidak memenuhi syarat.',
        };
      }
      setSelectedVoucherCode(found.code);
      const saved = evalResult.discountAmount + evalResult.shippingDiscountAmount;
      return {
        ok: true,
        message: `Voucher ${found.code} diterapkan! Hemat ${formatRupiah(saved)}.`,
      };
    },
    [cartRestaurant, cartSubtotal, getShippingForRestaurant, now, vouchers]
  );

  const clearVoucher = useCallback(() => {
    setSelectedVoucherCode(null);
  }, []);

  const pushNotification = useCallback(
    (params: {
      userId: string;
      title: string;
      body: string;
      orderId?: string;
      type: AppNotification['type'];
      sendDevicePush?: boolean;
    }) => {
      const entry: AppNotification = {
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId: params.userId,
        title: params.title,
        body: params.body,
        orderId: params.orderId,
        type: params.type,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [entry, ...prev]);
      void insertCloudNotification(entry);

      if (params.sendDevicePush && notificationsEnabled && params.orderId) {
        void sendOrderStatusNotification({
          orderId: params.orderId,
          title: params.title,
          body: params.body,
        });
      }
    },
    [notificationsEnabled]
  );

  // Orders
  const createOrder = useCallback(
    async (params: {
      paymentMethod: PaymentMethodId;
      orderNote?: string;
      customerName?: string;
      customerPhone?: string;
    }): Promise<CreateOrderResult> => {
      if (cart.length === 0 || !cartRestaurant) {
        return { ok: false, error: 'Keranjang masih kosong.' };
      }

      if (!selectedAddress) {
        return { ok: false, error: 'Pilih alamat pengiriman terlebih dahulu.' };
      }

      const opStatus = getRestaurantOperationalStatus(
        cartRestaurant.operatingHours,
        cartRestaurant.isTemporarilyClosed,
        now
      );
      if (!opStatus.canOrder) {
        return {
          ok: false,
          error: `${cartRestaurant.name} sedang ${opStatus.label.toLowerCase()}. Checkout tidak dapat dilanjutkan.`,
        };
      }

      // Validasi stok terbaru sebelum membuat pesanan
      for (const ci of cart) {
        const latestItem = menuItems.find((m) => m.id === ci.id);
        if (!latestItem || latestItem.stock < ci.qty) {
          return {
            ok: false,
            error: `Stok "${ci.name}" tidak mencukupi (tersisa ${latestItem?.stock ?? 0}).`,
          };
        }
      }

      const { distanceKm, shippingFee } = getShippingForRestaurant(cartRestaurant.id);
      const breakdown = calculateCheckoutBreakdown(
        cart,
        shippingFee,
        selectedVoucher,
        SERVICE_FEE_IDR,
        now
      );

      const createdIso = now.toISOString();
      const orderId = generateOrderId(now);
      const estimatedPrep = cart.reduce(
        (max, item) => Math.max(max, parsePrepMinutes(item.prepTime)),
        10
      );
      const estimatedDelivery = Math.ceil(distanceKm * 4) + 5;
      const paymentStatus: PaymentStatus =
        params.paymentMethod === 'cod'
          ? 'cod_due'
          : params.paymentMethod === 'bank_transfer'
          ? 'pending_verification'
          : 'paid';

      const newOrder: Order = {
        id: orderId,
        userId: user?.id ?? 'guest',
        customerName: (params.customerName || profile.name || 'Pelanggan').trim(),
        customerPhone: (params.customerPhone || profile.phone || '-').trim(),
        customerEmail: user?.email ?? 'guest@kafekoding.local',
        restaurantId: cartRestaurant.id,
        restaurantName: cartRestaurant.name,
        deliveryAddress: selectedAddress,
        distanceKm,
        items: cart.map((c) => ({
          menuItemId: c.id,
          name: c.name,
          imageUri: c.imageUri,
          unitPrice: c.unitPrice,
          originalPrice: c.originalPrice,
          qty: c.qty,
          note: c.note,
          spicyLevel: c.spicyLevel,
        })),
        orderNote: params.orderNote?.trim() || undefined,
        voucherCode: breakdown.voucherEvaluation.isValid
          ? selectedVoucher?.code
          : undefined,
        subtotalNormal: breakdown.subtotalNormal,
        subtotalEffective: breakdown.subtotalEffective,
        promoDiscount: breakdown.promoDiscount,
        shippingFee: breakdown.shippingFee,
        shippingDiscount: breakdown.shippingDiscount,
        serviceFee: breakdown.serviceFee,
        voucherDiscount: breakdown.voucherDiscount,
        totalPayment: breakdown.totalPayment,
        paymentMethod: params.paymentMethod,
        paymentStatus,
        status: 'pending_confirmation',
        statusHistory: [
          {
            status: 'pending_confirmation',
            timestamp: createdIso,
            note: 'Pesanan berhasil dibuat dan menunggu konfirmasi restoran.',
            actor: 'customer',
          },
        ],
        estimatedMinutes: estimatedPrep + estimatedDelivery,
        createdAt: createdIso,
        updatedAt: createdIso,
      };

      // Kurangi stok & kuota flash sale
      setBaseMenuItems((prev) =>
        prev.map((m) => {
          const ordered = cart.find((c) => c.id === m.id);
          if (!ordered) return m;
          const nextStock = Math.max(0, m.stock - ordered.qty);
          const nextFlash =
            ordered.isFlashSale && m.flashSale
              ? {
                  ...m.flashSale,
                  quotaRemaining: Math.max(0, m.flashSale.quotaRemaining - ordered.qty),
                }
              : m.flashSale;
          return { ...m, stock: nextStock, flashSale: nextFlash };
        })
      );

      setOrders((prev) => [newOrder, ...prev]);

      // Sinkronisasi penuh pesanan ke Supabase
      void insertCloudOrder(newOrder);

      const copy = buildStatusNotificationCopy(newOrder, 'pending_confirmation');
      pushNotification({
        userId: newOrder.userId,
        title: copy.title,
        body: copy.body,
        orderId: newOrder.id,
        type: 'order_status',
        sendDevicePush: true,
      });

      setCart([]);
      setSelectedVoucherCode(null);

      return { ok: true, order: newOrder };
    },
    [
      cart,
      cartRestaurant,
      getShippingForRestaurant,
      menuItems,
      now,
      profile.name,
      profile.phone,
      pushNotification,
      selectedAddress,
      selectedVoucher,
      user,
    ]
  );

  const updateOrderStatus = useCallback(
    async (
      orderId: string,
      nextStatus: OrderStatus,
      actor: 'customer' | 'admin' | 'system',
      note?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { ok: false, error: 'Pesanan tidak ditemukan.' };
      }

      const allowed = ORDER_STATUS_TRANSITIONS[target.status];
      if (!allowed.includes(nextStatus)) {
        return {
          ok: false,
          error: `Perubahan status dari "${ORDER_STATUS_LABELS[target.status]}" ke "${ORDER_STATUS_LABELS[nextStatus]}" tidak valid.`,
        };
      }

      const timestamp = new Date().toISOString();
      const eventNote = note?.trim() || `Status diperbarui menjadi ${ORDER_STATUS_LABELS[nextStatus]}.`;

      const nextPaymentStatus: PaymentStatus =
        nextStatus === 'cancelled'
          ? target.paymentStatus === 'paid'
            ? 'refunded'
            : 'unpaid'
          : nextStatus === 'completed'
          ? 'paid'
          : target.paymentStatus;

      const updated: Order = {
        ...target,
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        updatedAt: timestamp,
        statusHistory: [
          ...target.statusHistory,
          { status: nextStatus, timestamp, note: eventNote, actor },
        ],
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));

      // Sinkronisasi status, payment_status & status_history ke Supabase
      void updateCloudOrderStatus(updated);

      const copy = buildStatusNotificationCopy(updated, nextStatus);
      pushNotification({
        userId: updated.userId,
        title: copy.title,
        body: copy.body,
        orderId: updated.id,
        type: 'order_status',
        sendDevicePush: true,
      });

      return { ok: true };
    },
    [orders, pushNotification]
  );

  // Progres status pesanan otomatis berdasarkan estimasi waktu masak & kirim sesuai jarak
  useEffect(() => {
    if (!isHydrated || orders.length === 0) return;

    const currentMs = now.getTime();
    for (const order of orders) {
      if (order.status === 'completed' || order.status === 'cancelled') continue;
      if (user?.id && order.userId !== user.id && order.userId !== 'guest') continue;

      const createdMs = new Date(order.createdAt).getTime();
      if (Number.isNaN(createdMs)) continue;

      const elapsedMin = (currentMs - createdMs) / 60000;
      const prepMin = Math.max(
        2,
        order.items.reduce(
          (max, item) => Math.max(max, parsePrepMinutes('10 mnt') || 5),
          2
        )
      );
      const deliveryMin = Math.max(2, Math.ceil(order.distanceKm * 2));
      const totalEstMin = Math.max(order.estimatedMinutes || 10, prepMin + deliveryMin);

      // Jadwal transisi bertahap:
      // 1 mnt -> accepted
      // 2 mnt -> preparing
      // (totalEstMin - deliveryMin) -> delivering
      // totalEstMin -> completed
      const acceptAt = 1;
      const prepareAt = 2;
      const deliverAt = Math.max(3, totalEstMin - deliveryMin);
      const completeAt = Math.max(deliverAt + 2, totalEstMin);

      let targetNext: OrderStatus | null = null;
      let note = '';

      if (order.status === 'pending_confirmation' && elapsedMin >= acceptAt) {
        targetNext = 'accepted';
        note = `${order.restaurantName} menerima pesanan secara otomatis sesuai jadwal operasional.`;
      } else if (order.status === 'accepted' && elapsedMin >= prepareAt) {
        targetNext = 'preparing';
        note = `Dapur mulai menyiapkan makanan (estimasi ±${Math.max(1, Math.round(deliverAt - prepareAt))} menit).`;
      } else if (order.status === 'preparing' && elapsedMin >= deliverAt) {
        targetNext = 'delivering';
        note = `Pesanan selesai dimasak dan sedang diantar ke ${order.deliveryAddress.label} (±${order.distanceKm.toFixed(1)} km).`;
      } else if (order.status === 'delivering' && elapsedMin >= completeAt) {
        targetNext = 'completed';
        note = `Pesanan telah tiba di ${order.deliveryAddress.label} dan selesai.`;
      }

      if (targetNext) {
        void updateOrderStatus(order.id, targetNext, 'system', note);
        break; // Proses maksimal 1 transisi per detik agar state selalu konsisten
      }
    }
  }, [isHydrated, now, orders, updateOrderStatus, user?.id]);

  const reorderFromOrder = useCallback(
    (order: Order): AddToCartResult => {
      const rest = restaurants.find((r) => r.id === order.restaurantId);
      if (!rest) {
        return { ok: false, reason: 'not_found', message: 'Restoran tidak ditemukan.' };
      }
      const op = getRestaurantOperationalStatus(
        rest.operatingHours,
        rest.isTemporarilyClosed,
        now
      );
      if (!op.canOrder) {
        return {
          ok: false,
          reason: 'restaurant_closed',
          message: `${rest.name} sedang ${op.label.toLowerCase()}.`,
        };
      }

      const rebuilt: CartItem[] = [];
      for (const snap of order.items) {
        const live = menuItems.find((m) => m.id === snap.menuItemId);
        if (!live || live.stock <= 0) continue;
        rebuilt.push(
          buildCartItem(live, Math.min(live.stock, snap.qty), {
            note: snap.note,
            spicyLevel: snap.spicyLevel,
          })
        );
      }

      if (rebuilt.length === 0) {
        return { ok: false, reason: 'out_of_stock', message: 'Semua menu dari pesanan ini sedang habis.' };
      }

      setSelectedVoucherCode(null);
      setCart(rebuilt);
      return { ok: true };
    },
    [buildCartItem, menuItems, now, restaurants]
  );

  // Notifications
  const userNotifications = useMemo(
    () =>
      notifications.filter(
        (n) => !user?.id || n.userId === user.id || n.userId === 'guest'
      ),
    [notifications, user?.id]
  );

  const unreadNotificationCount = useMemo(
    () => userNotifications.filter((n) => !n.isRead).length,
    [userNotifications]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      if (user?.id) {
        void markCloudNotificationRead(user.id, id);
      }
    },
    [user?.id]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (user?.id) {
      void markAllCloudNotificationsRead(user.id);
    }
  }, [user?.id]);

  const setNotificationsEnabled = useCallback((enabled: boolean) => {
    setNotificationsEnabledState(enabled);
  }, []);

  // Reviews
  const addReview = useCallback(
    (params: {
      orderId: string;
      menuItemId: string;
      restaurantId: string;
      rating: number;
      comment: string;
      photoUri?: string;
    }): { ok: boolean; error?: string } => {
      const order = orders.find((o) => o.id === params.orderId);
      if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
      if (order.status !== 'completed') {
        return { ok: false, error: 'Ulasan hanya dapat diberikan setelah pesanan selesai.' };
      }
      const alreadyExists = reviews.some(
        (r) =>
          r.orderId === params.orderId &&
          r.menuItemId === params.menuItemId &&
          r.userId === (user?.id ?? 'guest')
      );
      if (alreadyExists) {
        return { ok: false, error: 'Anda sudah memberikan ulasan untuk item ini.' };
      }

      const ratingSafe = Math.max(1, Math.min(5, Math.round(params.rating)));
      const newReview: Review = {
        id: `rev-${Date.now()}`,
        orderId: params.orderId,
        menuItemId: params.menuItemId,
        restaurantId: params.restaurantId,
        userId: user?.id ?? 'guest',
        userName: profile.name || user?.email?.split('@')[0] || 'Pelanggan',
        rating: ratingSafe,
        comment: params.comment.trim(),
        photoUri: params.photoUri,
        createdAt: new Date().toISOString(),
      };
      setReviews((prev) => [newReview, ...prev]);
      void insertCloudReview(newReview);

      return { ok: true };
    },
    [orders, profile.name, reviews, user]
  );

  const updateReview = useCallback(
    (
      reviewId: string,
      patch: { rating?: number; comment?: string; photoUri?: string }
    ) => {
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                rating:
                  patch.rating !== undefined
                    ? Math.max(1, Math.min(5, Math.round(patch.rating)))
                    : r.rating,
                comment: patch.comment !== undefined ? patch.comment.trim() : r.comment,
                photoUri: patch.photoUri !== undefined ? patch.photoUri : r.photoUri,
                updatedAt: new Date().toISOString(),
              }
            : r
        )
      );
      if (user?.id) {
        void updateCloudReview(user.id, reviewId, {
          rating:
            patch.rating !== undefined
              ? Math.max(1, Math.min(5, Math.round(patch.rating)))
              : undefined,
          comment: patch.comment !== undefined ? patch.comment.trim() : undefined,
          photoUri: patch.photoUri,
        });
      }
    },
    [user?.id]
  );

  const deleteReview = useCallback(
    (reviewId: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (user?.id) {
        void deleteCloudReview(user.id, reviewId);
      }
    },
    [user?.id]
  );

  const getReviewsForMenuItem = useCallback(
    (menuItemId: string) => reviews.filter((r) => r.menuItemId === menuItemId),
    [reviews]
  );

  const getReviewsForRestaurant = useCallback(
    (restaurantId: string) => reviews.filter((r) => r.restaurantId === restaurantId),
    [reviews]
  );

  const getUserReviewForOrderItem = useCallback(
    (orderId: string, menuItemId: string) =>
      reviews.find(
        (r) =>
          r.orderId === orderId &&
          r.menuItemId === menuItemId &&
          r.userId === (user?.id ?? 'guest')
      ),
    [reviews, user?.id]
  );

  const userOrders = useMemo(
    () =>
      orders.filter(
        (o) => !user?.id || o.userId === user.id || o.userId === 'guest'
      ),
    [orders, user?.id]
  );

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      isHydrated,
      now,
      restaurants,
      menuItems,
      vouchers,
      cart,
      cartRestaurant,
      cartCount,
      cartSubtotal,
      favoriteIds,
      addresses,
      selectedAddress,
      selectedVoucherCode,
      selectedVoucher,
      orders,
      userOrders,
      notifications: userNotifications,
      unreadNotificationCount,
      reviews,
      notificationsEnabled,
      isUsingSupabaseMenus,
      getRestaurantById,
      getMenuItemById,
      getCartQty,
      getShippingForRestaurant,
      getCheckoutBreakdown,
      getReviewsForMenuItem,
      getReviewsForRestaurant,
      getUserReviewForOrderItem,
      addToCart,
      replaceCartWithItem,
      incrementCartItem,
      decrementCartItem,
      removeFromCart,
      updateCartItemNote,
      clearCart,
      toggleFavorite,
      isFavorite,
      selectAddress,
      addAddress,
      updateAddress,
      deleteAddress,
      applyVoucherCode,
      clearVoucher,
      createOrder,
      updateOrderStatus,
      reorderFromOrder,
      markNotificationRead,
      markAllNotificationsRead,
      setNotificationsEnabled,
      addReview,
      updateReview,
      deleteReview,
      refreshCatalog,
    }),
    [
      isHydrated,
      now,
      restaurants,
      menuItems,
      vouchers,
      cart,
      cartRestaurant,
      cartCount,
      cartSubtotal,
      favoriteIds,
      addresses,
      selectedAddress,
      selectedVoucherCode,
      selectedVoucher,
      orders,
      userOrders,
      userNotifications,
      unreadNotificationCount,
      reviews,
      notificationsEnabled,
      isUsingSupabaseMenus,
      getRestaurantById,
      getMenuItemById,
      getCartQty,
      getShippingForRestaurant,
      getCheckoutBreakdown,
      getReviewsForMenuItem,
      getReviewsForRestaurant,
      getUserReviewForOrderItem,
      addToCart,
      replaceCartWithItem,
      incrementCartItem,
      decrementCartItem,
      removeFromCart,
      updateCartItemNote,
      clearCart,
      toggleFavorite,
      isFavorite,
      selectAddress,
      addAddress,
      updateAddress,
      deleteAddress,
      applyVoucherCode,
      clearVoucher,
      createOrder,
      updateOrderStatus,
      reorderFromOrder,
      markNotificationRead,
      markAllNotificationsRead,
      setNotificationsEnabled,
      addReview,
      updateReview,
      deleteReview,
      refreshCatalog,
    ]
  );

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used inside MarketplaceProvider');
  }
  return ctx;
}
