import { supabase } from '@/lib/supabase';
import type {
  AppNotification,
  DeliveryAddress,
  Order,
  OrderStatus,
  PaymentStatus,
  Review,
} from '@/types/marketplace';

/**
 * Service sinkronisasi database Supabase untuk seluruh entitas marketplace:
 * - addresses
 * - favorites
 * - orders (detail lengkap JSONB agar sinkron user <-> admin)
 * - notifications
 * - reviews
 *
 * Seluruh operasi bersifat aman: mengembalikan null/false jika offline atau
 * user belum login, sehingga local storage tetap berfungsi sebagai cache.
 */

// ----------------------------------------------------------------------------
// 1. ADDRESSES
// ----------------------------------------------------------------------------
export async function fetchCloudAddresses(userId: string): Promise<DeliveryAddress[] | null> {
  try {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.warn('[cloud] fetch addresses:', error.message);
      return null;
    }

    return data.map((row: any) => ({
      id: String(row.id),
      label: String(row.label),
      recipientName: String(row.recipient_name ?? ''),
      phone: String(row.phone ?? ''),
      area: row.area ?? 'Tlogomas',
      fullAddress: String(row.full_address ?? ''),
      notes: row.notes ?? undefined,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      isDefault: Boolean(row.is_default),
      isSimulated: row.is_simulated !== false,
    }));
  } catch {
    return null;
  }
}

export async function upsertCloudAddress(userId: string, addr: DeliveryAddress): Promise<void> {
  try {
    const { error } = await supabase.from('addresses').upsert([
      {
        id: addr.id,
        user_id: userId,
        label: addr.label,
        recipient_name: addr.recipientName,
        phone: addr.phone,
        area: addr.area,
        full_address: addr.fullAddress,
        notes: addr.notes ?? null,
        latitude: addr.latitude,
        longitude: addr.longitude,
        is_default: Boolean(addr.isDefault),
        is_simulated: addr.isSimulated !== false,
      },
    ]);
    if (error) console.warn('[cloud] upsert address:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

export async function deleteCloudAddress(userId: string, addressId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', addressId)
      .eq('user_id', userId);
    if (error) console.warn('[cloud] delete address:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

// ----------------------------------------------------------------------------
// 2. FAVORITES
// ----------------------------------------------------------------------------
export async function fetchCloudFavoriteIds(userId: string): Promise<string[] | null> {
  try {
    const { data, error } = await supabase
      .from('favorites')
      .select('menu_item_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.warn('[cloud] fetch favorites:', error.message);
      return null;
    }
    return data.map((row: any) => String(row.menu_item_id));
  } catch {
    return null;
  }
}

export async function addCloudFavorite(userId: string, menuItemId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('favorites')
      .upsert([{ user_id: userId, menu_item_id: menuItemId }], {
        onConflict: 'user_id,menu_item_id',
      });
    if (error) console.warn('[cloud] add favorite:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

export async function removeCloudFavorite(userId: string, menuItemId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('menu_item_id', menuItemId);
    if (error) console.warn('[cloud] remove favorite:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

// ----------------------------------------------------------------------------
// 3. ORDERS
// ----------------------------------------------------------------------------
function mapRowToOrder(row: any): Order | null {
  if (!row.order_code || !row.items_json || !row.delivery_address) {
    return null;
  }
  const pricing = row.pricing_json ?? {};
  const totalPayment = Math.round(Number(pricing.totalPayment ?? row.total_price ?? 0));
  return {
    id: String(row.order_code),
    userId: String(row.user_id ?? 'guest'),
    customerName: String(row.customer_name ?? 'Pelanggan'),
    customerPhone: String(row.customer_phone ?? '-'),
    customerEmail: String(row.customer_email ?? ''),
    restaurantId: String(row.restaurant_id ?? ''),
    restaurantName: String(row.restaurant_name ?? 'Restoran'),
    deliveryAddress: row.delivery_address as DeliveryAddress,
    distanceKm: Number(row.distance_km ?? 0),
    items: Array.isArray(row.items_json) ? row.items_json : [],
    orderNote: row.order_note ?? undefined,
    voucherCode: row.voucher_code ?? undefined,
    subtotalNormal: Math.round(Number(pricing.subtotalNormal ?? totalPayment)),
    subtotalEffective: Math.round(Number(pricing.subtotalEffective ?? totalPayment)),
    promoDiscount: Math.round(Number(pricing.promoDiscount ?? 0)),
    shippingFee: Math.round(Number(pricing.shippingFee ?? 0)),
    shippingDiscount: Math.round(Number(pricing.shippingDiscount ?? 0)),
    serviceFee: Math.round(Number(pricing.serviceFee ?? 0)),
    voucherDiscount: Math.round(Number(pricing.voucherDiscount ?? 0)),
    totalPayment,
    paymentMethod: row.payment_method ?? 'cod',
    paymentStatus: (row.payment_status ?? 'paid') as PaymentStatus,
    status: (row.status ?? 'pending_confirmation') as OrderStatus,
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    estimatedMinutes: Number(row.estimated_minutes ?? 20),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
  };
}

export async function fetchCloudOrders(): Promise<Order[] | null> {
  try {
    // RLS otomatis mengembalikan pesanan milik user, atau SEMUA pesanan jika role = admin
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.warn('[cloud] fetch orders:', error.message);
      return null;
    }

    return data.map(mapRowToOrder).filter((o): o is Order => o !== null);
  } catch {
    return null;
  }
}

export async function insertCloudOrder(order: Order): Promise<void> {
  try {
    const itemsSummary = order.items.map((i) => `${i.qty}x ${i.name}`).join(', ');
    const { error } = await supabase.from('orders').insert([
      {
        order_code: order.id,
        user_id: order.userId === 'guest' ? null : order.userId,
        restaurant_id: order.restaurantId,
        restaurant_name: order.restaurantName,
        customer_name: order.customerName,
        customer_phone: order.customerPhone,
        customer_email: order.customerEmail,
        delivery_address: order.deliveryAddress,
        distance_km: order.distanceKm,
        items_summary: itemsSummary,
        items_json: order.items,
        order_note: order.orderNote ?? null,
        voucher_code: order.voucherCode ?? null,
        pricing_json: {
          subtotalNormal: order.subtotalNormal,
          subtotalEffective: order.subtotalEffective,
          promoDiscount: order.promoDiscount,
          shippingFee: order.shippingFee,
          shippingDiscount: order.shippingDiscount,
          serviceFee: order.serviceFee,
          voucherDiscount: order.voucherDiscount,
          totalPayment: order.totalPayment,
        },
        total_price: order.totalPayment,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        status: order.status,
        status_history: order.statusHistory,
        estimated_minutes: order.estimatedMinutes,
        created_at: order.createdAt,
        updated_at: order.updatedAt,
      },
    ]);
    if (error) console.warn('[cloud] insert order:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

export async function updateCloudOrderStatus(order: Order): Promise<void> {
  try {
    const { error } = await supabase
      .from('orders')
      .update({
        status: order.status,
        payment_status: order.paymentStatus,
        status_history: order.statusHistory,
        updated_at: order.updatedAt,
      })
      .eq('order_code', order.id);
    if (error) console.warn('[cloud] update order status:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

// ----------------------------------------------------------------------------
// 4. NOTIFICATIONS
// ----------------------------------------------------------------------------
export async function fetchCloudNotifications(
  userId: string
): Promise<AppNotification[] | null> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.warn('[cloud] fetch notifications:', error.message);
      return null;
    }

    return data.map((row: any) => ({
      id: String(row.id),
      userId: String(row.user_id),
      orderId: row.order_id ?? undefined,
      title: String(row.title),
      body: String(row.body),
      type: (row.type ?? 'order_status') as AppNotification['type'],
      isRead: Boolean(row.is_read),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    }));
  } catch {
    return null;
  }
}

export async function insertCloudNotification(notif: AppNotification): Promise<void> {
  if (!notif.userId || notif.userId === 'guest') return;
  try {
    const { error } = await supabase.from('notifications').insert([
      {
        id: notif.id,
        user_id: notif.userId,
        order_id: notif.orderId ?? null,
        title: notif.title,
        body: notif.body,
        type: notif.type,
        is_read: notif.isRead,
        created_at: notif.createdAt,
      },
    ]);
    if (error) console.warn('[cloud] insert notification:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

export async function markCloudNotificationRead(
  userId: string,
  notifId: string
): Promise<void> {
  try {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notifId)
      .eq('user_id', userId);
  } catch {
    // Abaikan jika offline
  }
}

export async function markAllCloudNotificationsRead(userId: string): Promise<void> {
  try {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId);
  } catch {
    // Abaikan jika offline
  }
}

// ----------------------------------------------------------------------------
// 5. REVIEWS
// ----------------------------------------------------------------------------
export async function fetchCloudReviews(): Promise<Review[] | null> {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.warn('[cloud] fetch reviews:', error.message);
      return null;
    }

    return data.map((row: any) => ({
      id: String(row.id),
      orderId: String(row.order_id),
      menuItemId: String(row.menu_item_id),
      restaurantId: String(row.restaurant_id),
      userId: String(row.user_id),
      userName: String(row.user_name ?? 'Pelanggan'),
      rating: Number(row.rating ?? 5),
      comment: String(row.comment ?? ''),
      photoUri: row.photo_uri ?? undefined,
      createdAt: String(row.created_at ?? new Date().toISOString()),
      updatedAt: row.updated_at ?? undefined,
    }));
  } catch {
    return null;
  }
}

export async function insertCloudReview(review: Review): Promise<{ ok: boolean; error?: string }> {
  if (!review.userId || review.userId === 'guest') {
    return { ok: false, error: 'User belum login.' };
  }
  try {
    const { error } = await supabase.from('reviews').upsert(
      [
        {
          id: review.id,
          order_id: review.orderId,
          menu_item_id: review.menuItemId,
          restaurant_id: review.restaurantId,
          user_id: review.userId,
          user_name: review.userName,
          rating: review.rating,
          comment: review.comment,
          photo_uri: review.photoUri ?? null,
          created_at: review.createdAt,
        },
      ],
      { onConflict: 'order_id,menu_item_id,user_id' }
    );
    if (error) {
      console.warn('[cloud] insert review:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message ?? 'Offline' };
  }
}

export async function updateCloudReview(
  userId: string,
  reviewId: string,
  patch: { rating?: number; comment?: string; photoUri?: string }
): Promise<void> {
  try {
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (patch.rating !== undefined) payload.rating = patch.rating;
    if (patch.comment !== undefined) payload.comment = patch.comment;
    if (patch.photoUri !== undefined) payload.photo_uri = patch.photoUri;

    const { error } = await supabase
      .from('reviews')
      .update(payload)
      .eq('id', reviewId)
      .eq('user_id', userId);
    if (error) console.warn('[cloud] update review:', error.message);
  } catch {
    // Abaikan jika offline
  }
}

export async function deleteCloudReview(userId: string, reviewId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('reviews')
      .delete()
      .eq('id', reviewId)
      .eq('user_id', userId);
    if (error) console.warn('[cloud] delete review:', error.message);
  } catch {
    // Abaikan jika offline
  }
}
