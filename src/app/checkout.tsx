import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { QuantityStepper, StatusPill } from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import { getRestaurantOperationalStatus } from '@/lib/time';
import type { PaymentMethodId } from '@/types/marketplace';

const PAYMENT_METHODS: {
  id: PaymentMethodId;
  label: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: 'qris',
    label: 'QRIS',
    desc: 'Pembayaran instan melalui kode QR',
    icon: 'qr-code-outline',
  },
  {
    id: 'ewallet',
    label: 'E-Wallet',
    desc: 'Pembayaran cepat dari dompet digital',
    icon: 'wallet-outline',
  },
  {
    id: 'bank_transfer',
    label: 'Transfer Bank',
    desc: 'Virtual account dengan konfirmasi otomatis',
    icon: 'business-outline',
  },
  {
    id: 'cod',
    label: 'Bayar di Tempat (COD)',
    desc: 'Bayar tunai saat pesanan tiba di lokasi',
    icon: 'cash-outline',
  },
];

export default function CheckoutScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { profile } = useAuth();
  const {
    now,
    cart,
    cartRestaurant,
    selectedAddress,
    selectedVoucher,
    getShippingForRestaurant,
    getCheckoutBreakdown,
    incrementCartItem,
    decrementCartItem,
    removeFromCart,
    clearVoucher,
    createOrder,
  } = useMarketplace();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('qris');
  const [orderNote, setOrderNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showQrisModal, setShowQrisModal] = useState(false);

  if (cart.length === 0 || !cartRestaurant) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.canvas }]}>
        <Ionicons name="bag-handle-outline" size={48} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
          Keranjang Masih Kosong
        </Text>
        <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
          Pilih makanan atau minuman favoritmu dari katalog untuk mulai memesan.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace('/(tabs)' as any)}
          style={[styles.emptyBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={styles.emptyBtnText}>Lihat Katalog</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const opStatus = getRestaurantOperationalStatus(
    cartRestaurant.operatingHours,
    cartRestaurant.isTemporarilyClosed,
    now
  );
  const shippingInfo = getShippingForRestaurant(cartRestaurant.id);
  const breakdown = getCheckoutBreakdown();

  const finalizeOrder = async () => {
    setIsSubmitting(true);
    try {
      const res = await createOrder({
        paymentMethod,
        orderNote,
        customerName: profile.name,
        customerPhone: profile.phone,
      });
      if (!res.ok || !res.order) {
        Alert.alert('Pesanan Gagal Dibuat', res.error ?? 'Silakan periksa kembali pesananmu.');
        return;
      }

      router.replace({
        pathname: '/order-success',
        params: { orderId: res.order.id },
      } as any);
    } finally {
      setIsSubmitting(false);
      setShowQrisModal(false);
    }
  };

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      Alert.alert('Alamat Belum Dipilih', 'Silakan pilih atau tambahkan alamat pengiriman terlebih dahulu.');
      return;
    }
    if (!opStatus.canOrder) {
      Alert.alert(
        'Restoran Sedang Tutup',
        `${cartRestaurant.name} sedang ${opStatus.label.toLowerCase()}. Checkout tidak tersedia saat ini.`
      );
      return;
    }

    if (paymentMethod === 'qris') {
      setShowQrisModal(true);
      return;
    }
    void finalizeOrder();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 14, paddingBottom: 110, gap: 12 }}
      >
        {/* 1. Alamat Pengiriman */}
        <TouchableOpacity
          onPress={() => router.push('/addresses' as any)}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Ionicons name="location" size={18} color={colors.brand} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Alamat Pengiriman
              </Text>
            </View>
            <Text style={[styles.linkText, { color: colors.brand }]}>Ubah</Text>
          </View>
          {selectedAddress ? (
            <View style={{ marginTop: 6, gap: 2 }}>
              <Text style={[styles.addrLabel, { color: colors.textPrimary }]}>
                {selectedAddress.label} · {selectedAddress.area}
              </Text>
              <Text style={[styles.addrText, { color: colors.textSecondary }]}>
                {selectedAddress.fullAddress}
              </Text>
              <Text style={[styles.addrMeta, { color: colors.textMuted }]}>
                {selectedAddress.recipientName} ({selectedAddress.phone}) · Estimasi jarak{' '}
                {shippingInfo.distanceKm.toFixed(1)} km
              </Text>
            </View>
          ) : (
            <Text style={{ fontSize: 12, color: colors.danger, marginTop: 6 }}>
              Ketuk untuk memilih alamat pengiriman
            </Text>
          )}
        </TouchableOpacity>

        {/* 2. Informasi Restoran */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Ionicons name="storefront-outline" size={18} color={colors.brand} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                {cartRestaurant.name}
              </Text>
            </View>
            <StatusPill restaurant={cartRestaurant} />
          </View>
          <Text style={[styles.smallNote, { color: colors.textMuted, marginTop: 4 }]}>
            Satu pesanan hanya berlaku untuk satu restoran · {opStatus.hoursLabel}
          </Text>
          {!opStatus.canOrder && (
            <View
              style={[
                styles.warningBox,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Ionicons name="warning-outline" size={16} color={colors.danger} />
              <Text style={[styles.warningText, { color: colors.danger }]}>
                Restoran sedang {opStatus.label.toLowerCase()}. Checkout dinonaktifkan hingga restoran buka.
              </Text>
            </View>
          )}
        </View>

        {/* 3 & 4. Daftar Makanan & Jumlah (+/- dan hapus) */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 8 }]}>
            Daftar Makanan ({cart.length} item)
          </Text>

          {cart.map((item, idx) => (
            <View
              key={item.id}
              style={[
                styles.itemRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
              ]}
            >
              <Image source={{ uri: item.imageUri }} style={styles.itemImg} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.itemTop}>
                  <Text
                    style={[styles.itemName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <TouchableOpacity
                    accessibilityLabel={`Hapus ${item.name}`}
                    onPress={() => removeFromCart(item.id)}
                    hitSlop={8}
                  >
                    <Ionicons name="close-circle-outline" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>

                {item.spicyLevel ? (
                  <Text style={[styles.smallNote, { color: colors.danger }]}>
                    Pedas Lvl {item.spicyLevel}
                  </Text>
                ) : null}
                {item.note ? (
                  <Text style={[styles.smallNote, { color: colors.textMuted }]}>
                    Catatan: {item.note}
                  </Text>
                ) : null}

                <View style={styles.itemBottom}>
                  <View>
                    <Text style={[styles.itemPrice, { color: colors.brand }]}>
                      {formatRupiah(item.unitPrice * item.qty)}
                    </Text>
                    <Text style={[styles.smallNote, { color: colors.textMuted }]}>
                      {formatRupiah(item.unitPrice)} / porsi
                    </Text>
                  </View>
                  <QuantityStepper
                    qty={item.qty}
                    onIncrement={() => {
                      const res = incrementCartItem(item.id);
                      if (!res.ok && res.message) {
                        Alert.alert('Tidak Dapat Menambah', res.message);
                      }
                    }}
                    onDecrement={() => decrementCartItem(item.id)}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* 5. Catatan Pesanan */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 8 }]}>
            Catatan Pesanan (Opsional)
          </Text>
          <TextInput
            value={orderNote}
            onChangeText={setOrderNote}
            placeholder="Contoh: minta alat makan, sambal dipisah..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.noteInput,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
            multiline
          />
        </View>

        {/* 6. Pilihan Voucher */}
        <TouchableOpacity
          onPress={() => router.push('/vouchers' as any)}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Ionicons name="ticket-outline" size={18} color={colors.brand} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Voucher & Promo
              </Text>
            </View>
            {selectedVoucher ? (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  clearVoucher();
                }}
              >
                <Text style={[styles.linkText, { color: colors.danger }]}>Hapus</Text>
              </TouchableOpacity>
            ) : (
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            )}
          </View>

          {selectedVoucher ? (
            <View style={{ marginTop: 6 }}>
              {breakdown.voucherEvaluation.isValid ? (
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.success }}>
                  {selectedVoucher.code} aktif · Hemat{' '}
                  {formatRupiah(
                    breakdown.voucherDiscount + breakdown.shippingDiscount
                  )}
                </Text>
              ) : (
                <Text style={{ fontSize: 12, fontWeight: '600', color: colors.danger }}>
                  {selectedVoucher.code} tidak berlaku: {breakdown.voucherEvaluation.reason}
                </Text>
              )}
            </View>
          ) : (
            <Text style={[styles.smallNote, { color: colors.textMuted, marginTop: 4 }]}>
              Pilih voucher DISKON10, MAKAN20, atau ONGKIR0
            </Text>
          )}
        </TouchableOpacity>

        {/* 7-10. Rincian Pembayaran */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 10 }]}>
            Rincian Pembayaran
          </Text>

          <View style={styles.costRow}>
            <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
              Subtotal makanan
            </Text>
            <Text style={[styles.costVal, { color: colors.textPrimary }]}>
              {formatRupiah(breakdown.subtotalEffective)}
            </Text>
          </View>

          {breakdown.promoDiscount > 0 && (
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: colors.success }]}>
                Hemat promo / flash sale (sudah terpotong)
              </Text>
              <Text style={[styles.costVal, { color: colors.success }]}>
                -{formatRupiah(breakdown.promoDiscount)}
              </Text>
            </View>
          )}

          <View style={styles.costRow}>
            <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
              Ongkir estimasi ({shippingInfo.distanceKm.toFixed(1)} km)
            </Text>
            <Text style={[styles.costVal, { color: colors.textPrimary }]}>
              {formatRupiah(breakdown.shippingFee)}
            </Text>
          </View>

          <View style={styles.costRow}>
            <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
              Biaya layanan
            </Text>
            <Text style={[styles.costVal, { color: colors.textPrimary }]}>
              {formatRupiah(breakdown.serviceFee)}
            </Text>
          </View>

          {breakdown.voucherDiscount > 0 && (
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: colors.success }]}>
                Diskon voucher ({selectedVoucher?.code})
              </Text>
              <Text style={[styles.costVal, { color: colors.success }]}>
                -{formatRupiah(breakdown.voucherDiscount)}
              </Text>
            </View>
          )}

          {breakdown.shippingDiscount > 0 && (
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: colors.success }]}>
                Potongan ongkir ({selectedVoucher?.code})
              </Text>
              <Text style={[styles.costVal, { color: colors.success }]}>
                -{formatRupiah(breakdown.shippingDiscount)}
              </Text>
            </View>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.costRow}>
            <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>
              Total Pembayaran
            </Text>
            <Text style={[styles.totalVal, { color: colors.brand }]}>
              {formatRupiah(breakdown.totalPayment)}
            </Text>
          </View>
        </View>

        {/* 11. Metode Pembayaran */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 10 }]}>
            Metode Pembayaran
          </Text>
          <View style={{ gap: 8 }}>
            {PAYMENT_METHODS.map((pm) => {
              const active = paymentMethod === pm.id;
              return (
                <TouchableOpacity
                  key={pm.id}
                  onPress={() => setPaymentMethod(pm.id)}
                  style={[
                    styles.pmRow,
                    {
                      backgroundColor: active ? colors.brandSubtle : colors.surfaceSubtle,
                      borderColor: active ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={pm.icon}
                    size={20}
                    color={active ? colors.brand : colors.textSecondary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.pmLabel,
                        { color: active ? colors.brand : colors.textPrimary },
                      ]}
                    >
                      {pm.label}
                    </Text>
                    <Text style={[styles.pmDesc, { color: colors.textMuted }]}>
                      {pm.desc}
                    </Text>
                  </View>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={active ? colors.brand : colors.textMuted}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* 12. Bottom Bar: Total & Tombol Buat Pesanan */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        <View>
          <Text style={{ fontSize: 11, color: colors.textMuted }}>Total Bayar</Text>
          <Text style={[styles.bottomPrice, { color: colors.brand }]}>
            {formatRupiah(breakdown.totalPayment)}
          </Text>
        </View>
        <TouchableOpacity
          disabled={isSubmitting || !opStatus.canOrder}
          onPress={handlePlaceOrder}
          style={[
            styles.placeBtn,
            {
              backgroundColor:
                isSubmitting || !opStatus.canOrder
                  ? colors.surfaceSubtle
                  : colors.brand,
            },
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text
              style={[
                styles.placeBtnText,
                { color: !opStatus.canOrder ? colors.textMuted : '#ffffff' },
              ]}
            >
              {!opStatus.canOrder ? 'Restoran Tutup' : 'Buat Pesanan'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Modal Pembayaran QRIS */}
      <Modal
        visible={showQrisModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowQrisModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.simBadge,
                { backgroundColor: colors.brandSubtle },
              ]}
            >
              <Text style={{ color: colors.brand, fontSize: 11, fontWeight: '800' }}>
                PEMBAYARAN QRIS
              </Text>
            </View>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Selesaikan Pembayaran
            </Text>
            <View
              style={[
                styles.fakeQrBox,
                { borderColor: colors.borderProminent, backgroundColor: colors.surfaceSubtle },
              ]}
            >
              <Ionicons name="qr-code" size={120} color={colors.textPrimary} />
            </View>
            <Text style={[styles.modalTotal, { color: colors.brand }]}>
              {formatRupiah(breakdown.totalPayment)}
            </Text>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              Tekan tombol konfirmasi setelah pembayaran selesai untuk membuat pesanan.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setShowQrisModal(false)}
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={isSubmitting}
                onPress={() => void finalizeOrder()}
                style={[styles.modalConfirmBtn, { backgroundColor: colors.brand }]}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '700' }}>
                    Konfirmasi Pembayaran
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 8,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  emptyBtn: { marginTop: 12, paddingHorizontal: 22, paddingVertical: 11, borderRadius: 10 },
  emptyBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  card: { borderRadius: 12, borderWidth: 1, padding: 14 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  linkText: { fontSize: 12, fontWeight: '700' },
  addrLabel: { fontSize: 13, fontWeight: '700' },
  addrText: { fontSize: 12, lineHeight: 17 },
  addrMeta: { fontSize: 11, marginTop: 2 },
  smallNote: { fontSize: 11 },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
  },
  warningText: { flex: 1, fontSize: 12, fontWeight: '600' },
  itemRow: { flexDirection: 'row', gap: 10, paddingVertical: 10 },
  itemImg: { width: 58, height: 58, borderRadius: 8 },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemName: { flex: 1, fontSize: 13, fontWeight: '700' },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  itemPrice: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  noteInput: {
    borderWidth: 1,
    borderRadius: 9,
    padding: 10,
    fontSize: 13,
    minHeight: 50,
    textAlignVertical: 'top',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
    gap: 8,
  },
  costLabel: { fontSize: 12, flex: 1 },
  costVal: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  divider: { height: 1, marginVertical: 8 },
  totalLabel: { fontSize: 14, fontWeight: '800' },
  totalVal: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  pmLabel: { fontSize: 13, fontWeight: '700' },
  pmDesc: { fontSize: 11, marginTop: 1 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  bottomPrice: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  placeBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    minWidth: 140,
    alignItems: 'center',
  },
  placeBtnText: { fontSize: 14, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  simBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  fakeQrBox: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  modalTotal: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  modalDesc: { fontSize: 12, textAlign: 'center', lineHeight: 17 },
  modalActions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 6 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalConfirmBtn: {
    flex: 1.5,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
});
