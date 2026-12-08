/*
================================================
TABLE OF CONTENTS — CODELAB 1 (LOCATION / GPS)
1.1 IMPORTS SECTION
1.2 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
    2.3 MAIN RENDER SECTION
        3.1 MAIN VIEW COMPONENT
            4.1 PAGE TITLE
            4.2 GET LOCATION BUTTON
            4.3 LOCATION RESULTS (IF ANY)
                5.1 LOCATION RESULTS MAIN VIEW COMPONENT
                    6.1 LATITUDE
                    6.2 LONGITUDE
                    6.3 ACCURACY
                    6.4 JARAK KE KAFE KODING (LOKAL)
1.3 STYLESHEET SECTION
================================================
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CoffeeTheme } from "@/constants/theme";

// Koordinat statis Outlet Kafe Koding (Kampus III UMM Malang) — tanpa API eksternal
const KAFE_COORDS = {
  latitude: -7.9211,
  longitude: 112.5992,
};

function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// 1.2 EXPORT DEFAULT FUNCTION
export default function LocationScreen() {
  // 2.1 STATE SECTION
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedMessage, setCopiedMessage] = useState<string | null>(null);

  // 2.2 FUNCTION SECTION
  async function getLocation() {
    setIsLoading(true);
    setErrorMessage(null);
    setCopiedMessage(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setErrorMessage("Izin akses lokasi ditolak oleh pengguna.");
        Alert.alert("Permission Denied", "Aplikasi membutuhkan izin lokasi untuk menghitung jarak pengantaran.");
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);

      if (Platform.OS !== "web") {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengambil lokasi perangkat.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }

  async function copyCoordinates() {
    if (!location) return;
    const text = `${location.coords.latitude.toFixed(6)}, ${location.coords.longitude.toFixed(6)}`;
    await Clipboard.setStringAsync(text);
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setCopiedMessage("Koordinat disalin ke clipboard.");
    setTimeout(() => setCopiedMessage(null), 2500);
  }

  const distanceKm = location
    ? calculateDistanceKm(
        location.coords.latitude,
        location.coords.longitude,
        KAFE_COORDS.latitude,
        KAFE_COORDS.longitude
      )
    : null;

  const deliveryFee =
    distanceKm !== null
      ? Math.max(5000, Math.round(distanceKm * 2500 / 500) * 500)
      : null;

  // 2.3 MAIN RENDER SECTION
  return (
    // 3.1 MAIN VIEW COMPONENT
    <View style={styles.screenWrapper}>
      <ScrollView
        style={styles.contentContainer}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* 4.1 PAGE TITLE */}
        <Text style={styles.eyebrow}>EXPO-LOCATION — CODELAB 1</Text>
        <Text style={styles.title}>Lokasi Pengantaran / GPS</Text>
        <Text style={styles.subtitle}>
          Ambil titik koordinat perangkat untuk verifikasi alamat pengantaran
          dan estimasi jarak ke outlet Kafe Koding.
        </Text>

        {/* 4.2 GET LOCATION BUTTON */}
        <Pressable
          style={({ pressed }) => [
            styles.button,
            isLoading && styles.buttonDisabled,
            pressed && !isLoading && styles.buttonPressed,
          ]}
          onPress={getLocation}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Ionicons name="navigate-outline" size={17} color="#ffffff" />
          )}
          <Text style={styles.buttonText}>
            {isLoading ? "Mengambil Lokasi..." : "Ambil Lokasi"}
          </Text>
        </Pressable>

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color={CoffeeTheme.colors.spicyRed}
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* 4.3 LOCATION RESULTS (IF ANY) */}
        {location && (
          // 5.1 LOCATION RESULTS MAIN VIEW COMPONENT
          <View style={styles.result}>
            {/* 6.1 LATITUDE */}
            <View style={styles.row}>
              <Text style={styles.label}>Latitude</Text>
              <Text style={styles.value}>{location.coords.latitude}</Text>
            </View>
            <View style={styles.divider} />

            {/* 6.2 LONGITUDE */}
            <View style={styles.row}>
              <Text style={styles.label}>Longitude</Text>
              <Text style={styles.value}>{location.coords.longitude}</Text>
            </View>
            <View style={styles.divider} />

            {/* 6.3 ACCURACY */}
            <View style={styles.row}>
              <Text style={styles.label}>Accuracy</Text>
              <Text style={styles.value}>
                {location.coords.accuracy !== null
                  ? `${location.coords.accuracy.toFixed(2)} meter`
                  : "Tidak tersedia"}
              </Text>
            </View>
            <View style={styles.divider} />

            {/* 6.4 JARAK KE KAFE KODING (LOKAL) */}
            <View style={styles.row}>
              <Text style={styles.label}>Jarak ke Outlet Kafe</Text>
              <Text style={styles.value}>
                {distanceKm !== null ? `${distanceKm.toFixed(2)} km` : "-"}
              </Text>
            </View>
            <View style={styles.divider} />

            <View style={styles.row}>
              <Text style={styles.label}>Estimasi Ongkir</Text>
              <Text style={styles.valueHighlight}>
                {deliveryFee !== null
                  ? `Rp ${deliveryFee.toLocaleString("id-ID")}`
                  : "-"}
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.copyBtn,
                pressed && styles.buttonPressed,
              ]}
              onPress={copyCoordinates}
            >
              <Ionicons
                name="copy-outline"
                size={14}
                color={CoffeeTheme.colors.brand}
              />
              <Text style={styles.copyBtnText}>Salin Koordinat</Text>
            </Pressable>

            {copiedMessage ? (
              <Text style={styles.copiedText}>{copiedMessage}</Text>
            ) : null}
          </View>
        )}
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
  container: {
    padding: 16,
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
    marginBottom: 16,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: CoffeeTheme.colors.brand,
    paddingVertical: 13,
    borderRadius: CoffeeTheme.radii.md,
    marginBottom: 14,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: CoffeeTheme.radii.md,
    backgroundColor: CoffeeTheme.colors.spicyRedBg,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.spicyRedBorder,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: CoffeeTheme.colors.spicyRed,
  },
  result: {
    backgroundColor: CoffeeTheme.colors.surface,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    padding: 14,
  },
  row: {
    paddingVertical: 8,
  },
  divider: {
    height: 1,
    backgroundColor: CoffeeTheme.colors.borderSubtle,
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
    color: CoffeeTheme.colors.textSecondary,
    marginBottom: 2,
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: CoffeeTheme.colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  valueHighlight: {
    fontSize: 15,
    fontWeight: "800",
    color: CoffeeTheme.colors.brand,
    fontVariant: ["tabular-nums"],
  },
  copyBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: CoffeeTheme.radii.md,
    backgroundColor: CoffeeTheme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
  },
  copyBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: CoffeeTheme.colors.brand,
  },
  copiedText: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    color: CoffeeTheme.colors.successGreen,
  },
});
