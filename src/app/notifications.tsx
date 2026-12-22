import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as Notifications from "expo-notifications";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { CoffeeTheme } from "@/constants/theme";
import {
  cancelNotification,
  clearAllNotifications,
  registerForPushNotifications,
  scheduleDailyNotification,
  scheduleDelayedNotification,
  sendInstantNotification,
} from "@/services/notificationService";

export default function NotificationsScreen() {
  const router = useRouter();
  const [lastNotificationId, setLastNotificationId] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState("");
  const [hour, setHour] = useState("08");
  const [minute, setMinute] = useState("00");
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await action();
      Alert.alert("Berhasil", success);
    } catch (error) {
      Alert.alert("Gagal", error instanceof Error ? error.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  };

  const scheduleFiveSeconds = () =>
    run(async () => {
      const id = await scheduleDelayedNotification(5);
      setLastNotificationId(id);
    }, "Notifikasi tertunda dijadwalkan 5 detik lagi.");

  const scheduleDaily = () =>
    run(async () => {
      const h = Number(hour);
      const m = Number(minute);
      if (!Number.isInteger(h) || h < 0 || h > 23 || !Number.isInteger(m) || m < 0 || m > 59) {
        throw new Error("Jam harus 0–23 dan menit 0–59.");
      }
      const id = await scheduleDailyNotification(h, m);
      setLastNotificationId(id);
    }, `Pengingat harian dijadwalkan pukul ${hour.padStart(2, "0")}:${minute.padStart(2, "0")}.`);

  const registerPush = () =>
    run(async () => {
      const token = await registerForPushNotifications();
      setPushToken(token);
    }, "Token push berhasil diperoleh.");

  const sendInstant = () =>
    run(async () => {
      const id = await sendInstantNotification();
      setLastNotificationId(id);
    }, "Notifikasi lokal instan dikirim.");

  const cancelLast = () =>
    run(async () => {
      if (!lastNotificationId) throw new Error("Belum ada notifikasi terjadwal yang tersimpan.");
      await cancelNotification(lastNotificationId);
      setLastNotificationId(null);
    }, "Notifikasi terjadwal terakhir berhasil dibatalkan.");

  const clearAll = () =>
    run(async () => {
      await clearAllNotifications();
      setLastNotificationId(null);
    }, "Semua notifikasi terjadwal dan notifikasi aktif dibersihkan.");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>MODUL 6 · PUSH NOTIFICATION</Text>
        <Text style={styles.title}>Pusat Notifikasi</Text>
        <Text style={styles.subtitle}>Uji notifikasi lokal, pengingat terjadwal, token push Expo, dan perutean berdasarkan payload.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>1. Notifikasi Lokal</Text>
        <Text style={styles.desc}>Notifikasi instan tampil langsung. Notifikasi tertunda akan muncul setelah lima detik.</Text>
        <TouchableOpacity style={styles.primary} disabled={busy} onPress={() => void sendInstant()}>
          <Ionicons name="notifications-outline" size={18} color="#fff" />
          <Text style={styles.primaryText}>Kirim Notifikasi Instan</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondary} disabled={busy} onPress={() => void scheduleFiveSeconds()}>
          <Ionicons name="timer-outline" size={18} color={CoffeeTheme.colors.brand} />
          <Text style={styles.secondaryText}>Jadwalkan 5 Detik</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>2. Alarm Harian</Text>
        <Text style={styles.desc}>Atur waktu pengingat harian menggunakan trigger DAILY dari Expo Notifications.</Text>
        <View style={styles.timeRow}>
          <TextInput style={styles.timeInput} value={hour} onChangeText={setHour} keyboardType="number-pad" maxLength={2} placeholder="08" />
          <Text style={styles.timeColon}>:</Text>
          <TextInput style={styles.timeInput} value={minute} onChangeText={setMinute} keyboardType="number-pad" maxLength={2} placeholder="00" />
          <TouchableOpacity style={styles.smallPrimary} disabled={busy} onPress={() => void scheduleDaily()}>
            <Text style={styles.primaryText}>Jadwalkan</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>3. Pembatalan Notifikasi</Text>
        <Text style={styles.desc}>ID terakhir: {lastNotificationId ?? "Belum ada"}</Text>
        <TouchableOpacity style={styles.secondary} disabled={busy} onPress={() => void cancelLast()}>
          <Ionicons name="close-circle-outline" size={18} color={CoffeeTheme.colors.brand} />
          <Text style={styles.secondaryText}>Batalkan Notifikasi Terakhir</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.danger} disabled={busy} onPress={() => Alert.alert("Konfirmasi", "Hapus semua notifikasi terjadwal dan notifikasi aktif?", [{ text: "Batal", style: "cancel" }, { text: "Hapus", style: "destructive", onPress: () => void clearAll() }])}>
          <Text style={styles.dangerText}>Bersihkan Semua Notifikasi</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>4. Remote Push & Expo Token</Text>
        <Text style={styles.desc}>Token hanya bisa diambil pada perangkat fisik. Salin token ke Expo Push Tool untuk menguji pengiriman jarak jauh.</Text>
        <TouchableOpacity style={styles.primary} disabled={busy} onPress={() => void registerPush()}>
          <Ionicons name="cloud-download-outline" size={18} color="#fff" />
          <Text style={styles.primaryText}>Minta Izin & Ambil Push Token</Text>
        </TouchableOpacity>
        {pushToken ? (
          <View style={styles.tokenBox}>
            <Text selectable style={styles.token}>{pushToken}</Text>
            <TouchableOpacity
              style={styles.copyButton}
              onPress={() => void Clipboard.setStringAsync(pushToken).then(() => Alert.alert("Tersalin", "Expo Push Token disalin."))}
            >
              <Ionicons name="copy-outline" size={15} color={CoffeeTheme.colors.brand} />
              <Text style={styles.secondaryText}>Salin Token</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        <Text style={styles.note}>Pengiriman remote dilakukan melalui https://expo.dev/notifications dengan payload JSON, misalnya {"{"}"screen":"/missions","orderId":"ORD-771"{"}"}.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>5. Uji Perutean Payload</Text>
        <Text style={styles.desc}>Tombol ini membuka layar tujuan seperti simulasi ketika notifikasi dengan payload screen diketuk.</Text>
        <TouchableOpacity style={styles.secondary} onPress={() => router.push("/missions" as any)}>
          <Ionicons name="navigate-outline" size={18} color={CoffeeTheme.colors.brand} />
          <Text style={styles.secondaryText}>Buka Layar Pesanan / Misi</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: CoffeeTheme.colors.canvas },
  content: { padding: 16, paddingBottom: 36, gap: 14, maxWidth: 720, width: "100%", alignSelf: "center" },
  hero: { paddingVertical: 8 },
  eyebrow: { color: CoffeeTheme.colors.brandSecondary, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  title: { color: CoffeeTheme.colors.textPrimary, fontSize: 25, fontWeight: "800", marginTop: 5 },
  subtitle: { color: CoffeeTheme.colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 5 },
  card: { backgroundColor: CoffeeTheme.colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: CoffeeTheme.colors.border, gap: 10 },
  sectionTitle: { color: CoffeeTheme.colors.textPrimary, fontSize: 15, fontWeight: "800" },
  desc: { color: CoffeeTheme.colors.textSecondary, fontSize: 12, lineHeight: 18 },
  primary: { backgroundColor: CoffeeTheme.colors.brand, padding: 12, borderRadius: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  secondary: { borderWidth: 1, borderColor: CoffeeTheme.colors.borderProminent, padding: 12, borderRadius: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  secondaryText: { color: CoffeeTheme.colors.brand, fontSize: 12, fontWeight: "700" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  timeInput: { width: 54, textAlign: "center", borderWidth: 1, borderColor: CoffeeTheme.colors.border, borderRadius: 8, padding: 9, color: CoffeeTheme.colors.textPrimary },
  timeColon: { color: CoffeeTheme.colors.textPrimary, fontWeight: "800" },
  smallPrimary: { flex: 1, alignItems: "center", backgroundColor: CoffeeTheme.colors.brand, padding: 11, borderRadius: 9 },
  danger: { padding: 11, borderRadius: 10, backgroundColor: "#FEE2E2", alignItems: "center" },
  dangerText: { color: "#B91C1C", fontSize: 12, fontWeight: "700" },
  tokenBox: { backgroundColor: CoffeeTheme.colors.surfaceSubtle, borderRadius: 8, padding: 10 },
  token: { color: CoffeeTheme.colors.textPrimary, fontSize: 11 },
  copyButton: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  note: { color: CoffeeTheme.colors.textMuted, fontSize: 11, lineHeight: 17 },
});
