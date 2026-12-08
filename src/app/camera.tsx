/*
================================================
TABLE OF CONTENTS — CODELAB 3 (CAMERA ACCESS)
1.1 IMPORTS SECTION
1.2 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
    2.3 CONDITIONAL RENDERING (PERMISSION & PREVIEW)
    2.4 MAIN RENDERING (CAMERAVIEW + CONTROLS)
1.3 STYLESHEET SECTION
================================================
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CoffeeTheme } from "@/constants/theme";

// 1.2 EXPORT DEFAULT FUNCTION
export default function CameraScreen() {
  // 2.1 STATE SECTION
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const cameraRef = useRef<CameraView | null>(null);

  // 2.2 FUNCTION SECTION
  async function toggleCameraFacing() {
    if (Platform.OS !== "web") {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // Abaikan jika perangkat tidak mendukung haptic
      }
    }
    setFacing((current) => (current === "back" ? "front" : "back"));
  }

  async function takePhoto() {
    if (!cameraRef.current) return;
    try {
      const captured = await cameraRef.current.takePictureAsync({
        quality: 0.7,
      });
      if (captured?.uri) {
        setPhotoUri(captured.uri);
        if (Platform.OS !== "web") {
          await Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
        }
      }
    } catch {
      // Abaikan jika capture gagal di lingkungan tanpa kamera fisik
    }
  }

  // 2.3 CONDITIONAL RENDERING
  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.infoText}>Memeriksa permission kamera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.permissionCard}>
          <Ionicons
            name="camera-outline"
            size={32}
            color={CoffeeTheme.colors.brand}
          />
          <Text style={styles.permissionTitle}>Akses Kamera Diperlukan</Text>
          <Text style={styles.permissionDesc}>
            Aplikasi membutuhkan izin kamera untuk memotret pesanan atau ulasan
            menu Kafe Koding.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.permissionButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Izinkan Kamera</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (photoUri) {
    return (
      <View style={styles.previewContainer}>
        <Image source={{ uri: photoUri }} style={styles.previewImage} />
        <View style={styles.previewBar}>
          <Text style={styles.previewLabel}>Foto Pesanan Kafe Koding</Text>
          <Pressable
            style={({ pressed }) => [
              styles.retakeButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => setPhotoUri(null)}
          >
            <Ionicons name="refresh-outline" size={16} color="#ffffff" />
            <Text style={styles.retakeButtonText}>Ambil Ulang</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 2.4 MAIN RENDERING
  return (
    <View style={styles.cameraContainer}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing} />

      {/* Overlay Kontrol Kamera */}
      <View style={styles.controlsOverlay}>
        <View style={styles.badgeRow}>
          <View style={styles.facingBadge}>
            <Text style={styles.facingBadgeText}>
              Kamera: {facing === "back" ? "Belakang" : "Depan"}
            </Text>
          </View>
        </View>

        <View style={styles.buttonRow}>
          <Pressable
            style={({ pressed }) => [
              styles.controlButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={toggleCameraFacing}
          >
            <Ionicons name="camera-reverse-outline" size={18} color="#ffffff" />
            <Text style={styles.controlButtonText}>Ganti Kamera</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.captureButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={takePhoto}
          >
            <Ionicons name="aperture-outline" size={18} color="#ffffff" />
            <Text style={styles.controlButtonText}>Ambil Foto</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    backgroundColor: CoffeeTheme.colors.canvas,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  infoText: {
    fontSize: 14,
    color: CoffeeTheme.colors.textSecondary,
  },
  permissionCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: CoffeeTheme.colors.surface,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  permissionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: CoffeeTheme.colors.textPrimary,
  },
  permissionDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    color: CoffeeTheme.colors.textSecondary,
    marginBottom: 6,
  },
  permissionButton: {
    width: "100%",
    backgroundColor: CoffeeTheme.colors.brand,
    paddingVertical: 12,
    borderRadius: CoffeeTheme.radii.md,
    alignItems: "center",
  },
  permissionButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  camera: {
    flex: 1,
  },
  controlsOverlay: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    gap: 12,
  },
  badgeRow: {
    alignItems: "center",
  },
  facingBadge: {
    backgroundColor: "rgba(38, 32, 27, 0.82)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  facingBadgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  controlButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(38, 32, 27, 0.88)",
    paddingVertical: 13,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  captureButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: CoffeeTheme.colors.brand,
    paddingVertical: 13,
    borderRadius: CoffeeTheme.radii.md,
  },
  controlButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  buttonPressed: {
    opacity: 0.85,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  previewImage: {
    flex: 1,
    resizeMode: "contain",
  },
  previewBar: {
    backgroundColor: CoffeeTheme.colors.surface,
    borderTopWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  previewLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: CoffeeTheme.colors.textPrimary,
  },
  retakeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: CoffeeTheme.colors.brand,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: CoffeeTheme.radii.md,
  },
  retakeButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
});
