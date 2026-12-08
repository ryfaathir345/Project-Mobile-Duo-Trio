/*
================================================
TABLE OF CONTENTS — CODELAB 2 (DOCUMENT PICKER)
1.1 IMPORTS SECTION
1.2 EXPORT DEFAULT FUNCTION
    2.1 STATE SECTION
    2.2 FUNCTION SECTION
    2.3 MAIN RENDER SECTION
        3.1 MAIN VIEW COMPONENT
            4.1 PAGE TITLE
            4.2 PICK DOCUMENT BUTTON
            4.3 DOCUMENT INFORMATION (IF ANY)
                5.1 DOCUMENT INFORMATION MAIN VIEW COMPONENT
                    6.1 FILE NAME
                    6.2 FILE SIZE
                    6.3 FILE MIME TYPE
                    6.4 FILE URI
1.3 STYLESHEET SECTION
================================================
*/

// 1.1 IMPORTS SECTION
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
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

// 1.2 EXPORT DEFAULT FUNCTION
export default function DocumentScreen() {
  // 2.1 STATE SECTION
  const [document, setDocument] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState<boolean>(false);

  // 2.2 FUNCTION SECTION
  async function pickDocument() {
    setStatusMessage(null);
    setCopiedUri(false);

    try {
      const result = await DocumentPicker.getDocumentAsync({});

      // Membedakan DocumentPickerSuccessResult dan DocumentPickerCanceledResult
      if (!result.canceled) {
        setDocument(result.assets[0]);
        setStatusMessage("Dokumen berhasil dipilih.");
        if (Platform.OS !== "web") {
          await Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
        }
      } else {
        setStatusMessage("Pemilihan dokumen dibatalkan oleh pengguna.");
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Gagal membuka pemilih dokumen."
      );
    }
  }

  async function handleCopyUri() {
    if (!document) return;
    await Clipboard.setStringAsync(document.uri);
    if (Platform.OS !== "web") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setCopiedUri(true);
    setTimeout(() => setCopiedUri(false), 2500);
  }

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
        <Text style={styles.eyebrow}>EXPO-DOCUMENT-PICKER — CODELAB 2</Text>
        <Text style={styles.title}>Unggah Bukti Bayar / Struk</Text>
        <Text style={styles.subtitle}>
          Pilih satu berkas dari penyimpanan perangkat (PDF, gambar struk, atau
          dokumen lain) untuk membaca metadata file secara lokal.
        </Text>

        {/* 4.2 PICK DOCUMENT BUTTON */}
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          onPress={pickDocument}
        >
          <Ionicons name="folder-open-outline" size={17} color="#ffffff" />
          <Text style={styles.buttonText}>Pilih Dokumen</Text>
        </Pressable>

        {statusMessage ? (
          <Text style={styles.statusText}>{statusMessage}</Text>
        ) : null}

        {/* 4.3 DOCUMENT INFORMATION (IF ANY) */}
        {document && (
          // 5.1 DOCUMENT INFORMATION MAIN VIEW COMPONENT
          <View style={styles.result}>
            {/* 6.1 FILE NAME */}
            <View style={styles.row}>
              <Text style={styles.label}>Nama File</Text>
              <Text style={styles.value}>{document.name}</Text>
            </View>
            <View style={styles.divider} />

            {/* 6.2 FILE SIZE */}
            <View style={styles.row}>
              <Text style={styles.label}>Ukuran</Text>
              <Text style={styles.value}>
                {document.size
                  ? `${document.size.toLocaleString("id-ID")} bytes`
                  : "Tidak diketahui"}
              </Text>
            </View>
            <View style={styles.divider} />

            {/* 6.3 FILE MIME TYPE */}
            <View style={styles.row}>
              <Text style={styles.label}>MIME Type</Text>
              <Text style={styles.value}>
                {document.mimeType ?? "Tidak diketahui"}
              </Text>
            </View>
            <View style={styles.divider} />

            {/* 6.4 FILE URI */}
            <View style={styles.row}>
              <Text style={styles.label}>URI</Text>
              <Text style={styles.uri}>{document.uri}</Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.copyBtn,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleCopyUri}
            >
              <Ionicons
                name="copy-outline"
                size={14}
                color={CoffeeTheme.colors.brand}
              />
              <Text style={styles.copyBtnText}>
                {copiedUri ? "URI Tersalin" : "Salin URI File"}
              </Text>
            </Pressable>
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
    marginBottom: 12,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  statusText: {
    fontSize: 12,
    color: CoffeeTheme.colors.textSecondary,
    marginBottom: 12,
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
  uri: {
    fontSize: 12,
    lineHeight: 17,
    color: CoffeeTheme.colors.textSecondary,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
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
});
