import type { CartItem, Voucher } from '@/types/marketplace';

/**
 * Seluruh kalkulasi harga menggunakan integer Rupiah
 * agar bebas dari floating-point error dan selalu konsisten antara keranjang & checkout.
 */

export const SERVICE_FEE_IDR = 2000;

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return `Rp${safe.toLocaleString('id-ID')}`;
}

export interface VoucherEvaluation {
  isValid: boolean;
  reason?: string;
  discountAmount: number; // Potongan terhadap subtotal makanan
  shippingDiscountAmount: number; // Potongan terhadap ongkir
}

export function evaluateVoucher(
  voucher: Voucher | null | undefined,
  subtotalEffective: number,
  shippingFee: number,
  now: Date = new Date()
): VoucherEvaluation {
  if (!voucher) {
    return { isValid: false, discountAmount: 0, shippingDiscountAmount: 0 };
  }

  if (!voucher.isActive) {
    return {
      isValid: false,
      reason: 'Voucher sedang tidak aktif.',
      discountAmount: 0,
      shippingDiscountAmount: 0,
    };
  }

  const expiry = new Date(voucher.validUntil);
  if (!Number.isNaN(expiry.getTime()) && now.getTime() > expiry.getTime()) {
    return {
      isValid: false,
      reason: 'Masa berlaku voucher sudah berakhir.',
      discountAmount: 0,
      shippingDiscountAmount: 0,
    };
  }

  if (subtotalEffective < voucher.minPurchase) {
    const kekurangan = voucher.minPurchase - subtotalEffective;
    return {
      isValid: false,
      reason: `Minimal pembelian ${formatRupiah(voucher.minPurchase)} (kurang ${formatRupiah(kekurangan)}).`,
      discountAmount: 0,
      shippingDiscountAmount: 0,
    };
  }

  if (voucher.type === 'percent') {
    const raw = Math.floor((subtotalEffective * voucher.value) / 100);
    const capped = Math.min(raw, voucher.maxDiscount, subtotalEffective);
    return {
      isValid: true,
      discountAmount: Math.round(capped),
      shippingDiscountAmount: 0,
    };
  }

  if (voucher.type === 'fixed') {
    const capped = Math.min(voucher.value, voucher.maxDiscount, subtotalEffective);
    return {
      isValid: true,
      discountAmount: Math.round(capped),
      shippingDiscountAmount: 0,
    };
  }

  // free_shipping
  const cappedShipping = Math.min(voucher.maxDiscount, shippingFee);
  return {
    isValid: true,
    discountAmount: 0,
    shippingDiscountAmount: Math.round(cappedShipping),
  };
}

export interface CheckoutBreakdown {
  subtotalNormal: number;
  subtotalEffective: number;
  promoDiscount: number;
  shippingFee: number;
  shippingDiscount: number;
  serviceFee: number;
  voucherDiscount: number;
  totalPayment: number;
  voucherEvaluation: VoucherEvaluation;
}

/**
 * Formula konsisten:
 * subtotalNormal = sum(originalPrice * qty)
 * subtotalEffective = sum(unitPrice * qty)
 * promoDiscount = max(0, subtotalNormal - subtotalEffective)
 * totalPayment = subtotalEffective + shippingFee + serviceFee - voucherDiscount - shippingDiscount
 * (dijamin tidak double-discount promo karena sudah memakai subtotalEffective)
 */
export function calculateCheckoutBreakdown(
  items: CartItem[],
  shippingFee: number,
  voucher: Voucher | null | undefined,
  serviceFee: number = SERVICE_FEE_IDR,
  now: Date = new Date()
): CheckoutBreakdown {
  const subtotalNormal = items.reduce(
    (sum, item) => sum + Math.round(item.originalPrice) * item.qty,
    0
  );
  const subtotalEffective = items.reduce(
    (sum, item) => sum + Math.round(item.unitPrice) * item.qty,
    0
  );
  const promoDiscount = Math.max(0, subtotalNormal - subtotalEffective);
  const safeShipping = Math.max(0, Math.round(shippingFee));
  const safeService = items.length > 0 ? Math.max(0, Math.round(serviceFee)) : 0;

  const voucherEvaluation = evaluateVoucher(
    voucher,
    subtotalEffective,
    safeShipping,
    now
  );

  const voucherDiscount = voucherEvaluation.isValid
    ? voucherEvaluation.discountAmount
    : 0;
  const shippingDiscount = voucherEvaluation.isValid
    ? voucherEvaluation.shippingDiscountAmount
    : 0;

  const totalPayment = Math.max(
    0,
    subtotalEffective + safeShipping + safeService - voucherDiscount - shippingDiscount
  );

  return {
    subtotalNormal,
    subtotalEffective,
    promoDiscount,
    shippingFee: safeShipping,
    shippingDiscount,
    serviceFee: safeService,
    voucherDiscount,
    totalPayment,
    voucherEvaluation,
  };
}
