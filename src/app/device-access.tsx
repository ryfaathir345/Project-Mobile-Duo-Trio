/*
================================================
TABLE OF CONTENTS — MODUL 5 DEVICE ACCESS HUB
1.1 IMPORTS SECTION
1.2 EXPORT DEFAULT FUNCTION
    2.1 STATE & HOOKS SECTION (expo-battery, expo-device)
    2.2 FUNCTION SECTION (expo-haptics, expo-clipboard)
    2.3 MAIN RENDER SECTION
1.3 STYLESHEET SECTION
================================================
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import * as Battery from "expo-battery";
import * as Clipboard from "expo-clipboard";
import * as Device from "expo-device";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CoffeeTheme } from "@/constants/theme";

function formatBatteryState(state: Battery.BatteryState): string {
  switch (state) {
    case Battery.BatteryState.CHARGING:
      return "Sedang Mengisi Daya";
    case Battery.BatteryState.FULL:
      return "Penuh";
    case Battery.BatteryState.UNPLUGGED:
      return "Tidak Mengisi Daya";
    default:
      return "Tidak Diketahui";
  }
}

// 1.2 EXPORT DEFAULT FUNCTION
export default function DeviceAccessHubScreen() {
  const router = useRouter();

  // 2.1 STATE & HOOKS SECTION
  // Library Expo Device Access lainnya (di luar location, camera, document-picker):
  // expo-battery, expo-device, expo-haptics, expo-clipboard
  const batteryLevel = Battery.useBatteryLevel();
  const batteryState = Battery.useBatteryState();
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const batteryPercent =
    batteryLevel !== null && batteryLevel >= 0
      ? `${Math.round(batteryLevel * 100)}%`
      : "Tidak tersedia";

  const deviceSummary = `${Device.brand ?? "Perangkat"} ${Device.modelName ?? "Unknown"} (${Device.osName ?? Platform.OS} ${Device.osVersion ?? ""}) — Baterai ${batteryPercent}`;

  // 2.2 FUNCTION SECTION
  const triggerHaptic = async (
    style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium
  ) => {
    if (Platform.OS !== "web") {
      try {
        await Haptics.impactAsync(style);
      } catch {
        // Abaikan jika perangkat tidak mendukung haptic
      }
    }
  };

  const handleNavigate = async (path: "/location" | "/document" | "/camera") => {
    await triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    router.push(path as any);
  };

  const handleCopyDeviceInfo = async () => {
    await Clipboard.setStringAsync(deviceSummary);
    if (Platform.OS !== "web") {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {
        // Abaikan jika tidak didukung
      }
    }
    setCopiedNotice("Info perangkat berhasil disalin ke clipboard.");
    setTimeout(() => setCopiedNotice(null), 2500);
  };

  // 2.3 MAIN RENDER SECTION
  return (
    <View style={styles.screenWrapper}>
      <ScrollView
        style={styles.contentContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Ringkas */}
        <View style={styles.headerBlock}>
          <Text style={styles.eyebrow}>MODUL 5 — NATIVE DEVICE ACCESS</Text>
          <Text style={styles.title}>Akses Perangkat Kafe Koding</Text>
          <Text style={styles.subtitle}>
            Integrasi perangkat keras native Expo untuk layanan lokasi antar,
            unggah bukti transaksi, kamera ulasan, serta sensor perangkat.
          </Text>
        </View>

        {/* Bagian 1: Fitur Utama Modul 5 (Codelab 1 - 3) */}
        <Text style={styles.sectionLabel}>FITUR UTAMA MODUL (CODELAB 1–3)</Text>

        <View style={styles.listContainer}>
          <Pressable
            style={({ pressed }) => [
              styles.featureRow,
              pressed && styles.featureRowPressed,
            ]}
            onPress={() => void handleNavigate("/location")}
          >
            <View style={styles.iconBox}>
              <Ionicons
                name="location-outline"
                size={20}
                color={CoffeeTheme.colors.brand}
              />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>Lokasi & Jarak Outlet (GPS)</Text>
              <Text style={styles.featureDesc}>
                expo-location — Ambil koordinat, akurasi, dan estimasi ongkir ke Kafe Koding.
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={CoffeeTheme.colors.textMuted}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            style={({ pressed }) => [
              styles.featureRow,
              pressed && styles.featureRowPressed,
            ]}
            onPress={() => void handleNavigate("/document")}
          >
            <View style={styles.iconBox}>
              <Ionicons
                name="document-attach-outline"
                size={20}
                color={CoffeeTheme.colors.brand}
              />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>Unggah Bukti Bayar / Struk</Text>
              <Text style={styles.featureDesc}>
                expo-document-picker — Pilih dokumen lokal & baca metadata file.
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={CoffeeTheme.colors.textMuted}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            style={({ pressed }) => [
              styles.featureRow,
              pressed && styles.featureRowPressed,
            ]}
            onPress={() => void handleNavigate("/camera")}
          >
            <View style={styles.iconBox}>
              <Ionicons
                name="camera-outline"
                size={20}
                color={CoffeeTheme.colors.brand}
              />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>Kamera Foto Pesanan</Text>
              <Text style={styles.featureDesc}>
                expo-camera — Izin kamera, live preview, ganti kamera depan/belakang & potret.
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={CoffeeTheme.colors.textMuted}
            />
          </Pressable>
        </View>

        {/* Bagian 2: Library Expo Device Access Tambahan (Kriteria 10%) */}
        <Text style={styles.sectionLabel}>
          LIBRARY DEVICE ACCESS TAMBAHAN (BATTERY, DEVICE, HAPTICS, CLIPBOARD)
        </Text>

        <View style={styles.infoPanel}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Perangkat</Text>
            <Text style={styles.metricValue}>
              {Device.brand ?? "Generic"} {Device.modelName ?? Platform.OS}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Sistem Operasi</Text>
            <Text style={styles.metricValue}>
              {Device.osName ?? Platform.OS} {Device.osVersion ?? ""}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Daya Baterai (expo-battery)</Text>
            <Text style={[styles.metricValue, styles.tabular]}>
              {batteryPercent}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Status Pengisian</Text>
            <Text style={styles.metricValue}>
              {formatBatteryState(batteryState)}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && styles.btnPressed,
            ]}
            onPress={() => void triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy)}
          >
            <Ionicons
              name="phone-portrait-outline"
              size={15}
              color={CoffeeTheme.colors.brand}
            />
            <Text style={styles.secondaryBtnText}>Uji Getar (Haptics)</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.btnPressed,
            ]}
            onPress={() => void handleCopyDeviceInfo()}
          >
            <Ionicons name="copy-outline" size={15} color="#ffffff" />
            <Text style={styles.primaryBtnText}>Salin Info (Clipboard)</Text>
          </Pressable>
        </View>

        {copiedNotice ? (
          <View style={styles.noticeBox}>
            <Ionicons
              name="checkmark-circle-outline"
              size={15}
              color={CoffeeTheme.colors.successGreen}
            />
            <Text style={styles.noticeText}>{copiedNotice}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: CoffeeTheme.colors.canvas,
    alignItems: "center",
  },
  contentContainer: {
    flex: 1,
    width: "100%",
    maxWidth: CoffeeTheme.layout.maxDetailWidth,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBlock: {
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: CoffeeTheme.colors.brandSecondary,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: CoffeeTheme.colors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: CoffeeTheme.colors.textSecondary,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    color: CoffeeTheme.colors.textMuted,
    marginBottom: 8,
    marginTop: 4,
  },
  listContainer: {
    backgroundColor: CoffeeTheme.colors.surface,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    marginBottom: 20,
    overflow: "hidden",
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  featureRowPressed: {
    backgroundColor: CoffeeTheme.colors.surfaceSubtle,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: CoffeeTheme.radii.md,
    backgroundColor: CoffeeTheme.colors.brandSubtle,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTextCol: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: CoffeeTheme.colors.textPrimary,
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: CoffeeTheme.colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: CoffeeTheme.colors.borderSubtle,
  },
  infoPanel: {
    backgroundColor: CoffeeTheme.colors.surface,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    gap: 12,
  },
  metricLabel: {
    fontSize: 12,
    color: CoffeeTheme.colors.textSecondary,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
    color: CoffeeTheme.colors.textPrimary,
    textAlign: "right",
    flexShrink: 1,
  },
  tabular: {
    fontVariant: ["tabular-nums"],
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: CoffeeTheme.radii.md,
    backgroundColor: CoffeeTheme.colors.surface,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.borderProminent,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: CoffeeTheme.colors.brand,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: CoffeeTheme.radii.md,
    backgroundColor: CoffeeTheme.colors.brand,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#ffffff",
  },
  btnPressed: {
    opacity: 0.85,
  },
  noticeBox: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: CoffeeTheme.radii.md,
    backgroundColor: CoffeeTheme.colors.successGreenBg,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.successGreenBorder,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: "600",
    color: CoffeeTheme.colors.successGreen,
  },
});
