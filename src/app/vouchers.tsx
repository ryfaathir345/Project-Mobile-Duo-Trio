import React, { useState } from 'react';
import {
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
import { useMarketplace } from '@/context/MarketplaceContext';
import { evaluateVoucher, formatRupiah } from '@/lib/pricing';

export default function VouchersScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    now,
    vouchers,
    cartSubtotal,
    cartRestaurant,
    getShippingForRestaurant,
    selectedVoucherCode,
    applyVoucherCode,
    clearVoucher,
  } = useMarketplace();

  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const shippingFee = cartRestaurant
    ? getShippingForRestaurant(cartRestaurant.id).shippingFee
    : 10000;

  const handleApply = (code: string) => {
    const res = applyVoucherCode(code);
    setFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) {
      setCodeInput('');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.inputBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <TextInput
          value={codeInput}
          onChangeText={setCodeInput}
          placeholder="Masukkan kode voucher (contoh: DISKON10)"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="characters"
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
        <TouchableOpacity
          onPress={() => handleApply(codeInput)}
          style={[styles.applyBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={styles.applyBtnText}>Pakai</Text>
        </TouchableOpacity>
      </View>

      {feedback && (
        <View
          style={[
            styles.feedbackBox,
            {
              backgroundColor: feedback.ok ? colors.successBg : colors.dangerBg,
              borderColor: feedback.ok ? colors.successBorder : colors.dangerBorder,
            },
          ]}
        >
          <Ionicons
            name={feedback.ok ? 'checkmark-circle' : 'alert-circle'}
            size={16}
            color={feedback.ok ? colors.success : colors.danger}
          />
          <Text
            style={{
              flex: 1,
              fontSize: 12,
              fontWeight: '600',
              color: feedback.ok ? colors.success : colors.danger,
            }}
          >
            {feedback.msg}
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={[styles.infoText, { color: colors.textMuted }]}>
          Subtotal keranjang saat ini: {formatRupiah(cartSubtotal)}
        </Text>

        {vouchers.map((v) => {
          const isSelected = selectedVoucherCode === v.code;
          const evalRes = evaluateVoucher(v, cartSubtotal, shippingFee, now);
          const saved = evalRes.discountAmount + evalRes.shippingDiscountAmount;

          return (
            <View
              key={v.code}
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: isSelected ? colors.brand : colors.border,
                  opacity: v.isActive ? 1 : 0.65,
                },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.codePill, { backgroundColor: colors.brandSubtle }]}>
                  <Text style={[styles.codeText, { color: colors.brand }]}>
                    {v.code}
                  </Text>
                </View>
                <Text style={[styles.minText, { color: colors.textMuted }]}>
                  Min. {formatRupiah(v.minPurchase)}
                </Text>
              </View>

              <Text style={[styles.title, { color: colors.textPrimary }]}>{v.title}</Text>
              <Text style={[styles.desc, { color: colors.textSecondary }]}>
                {v.description}
              </Text>
              <Text style={[styles.terms, { color: colors.textMuted }]}>{v.terms}</Text>

              {!evalRes.isValid && (
                <Text style={[styles.reasonText, { color: colors.danger }]}>
                  {evalRes.reason}
                </Text>
              )}

              <View style={styles.cardFooter}>
                <Text style={[styles.validText, { color: colors.textMuted }]}>
                  Berlaku s.d.{' '}
                  {new Date(v.validUntil).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>

                {isSelected ? (
                  <TouchableOpacity
                    onPress={clearVoucher}
                    style={[styles.useBtn, { borderColor: colors.danger, borderWidth: 1 }]}
                  >
                    <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>
                      Hapus
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    disabled={!evalRes.isValid}
                    onPress={() => {
                      handleApply(v.code);
                      if (evalRes.isValid && router.canGoBack()) {
                        router.back();
                      }
                    }}
                    style={[
                      styles.useBtn,
                      {
                        backgroundColor: evalRes.isValid
                          ? colors.brand
                          : colors.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: evalRes.isValid ? '#fff' : colors.textMuted,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {evalRes.isValid ? `Pakai (-${formatRupiah(saved)})` : 'Belum Memenuhi'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inputBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderBottomWidth: 1,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  applyBtn: {
    paddingHorizontal: 18,
    borderRadius: 9,
    justifyContent: 'center',
  },
  applyBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  infoText: { fontSize: 12, fontWeight: '600' },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codePill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  codeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  minText: { fontSize: 11, fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  desc: { fontSize: 12, lineHeight: 17 },
  terms: { fontSize: 11, lineHeight: 16 },
  reasonText: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  validText: { fontSize: 11 },
  useBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
});
