# Kafe Koding — Panduan Lengkap Demo Modul 5 (Native Device Access)

Dokumen ini adalah panduan lengkap untuk pelaksanaan **Demo Praktikum Pemrograman Mobile Modul 5 (Device Access — Versi 3.1)** di Laboratorium Informatika Universitas Muhammadiyah Malang (UMM).

Aplikasi **Kafe Koding** pada tahap ini telah mengintegrasikan seluruh materi Modul 1–4 bersama **Modul 5 (Native Device Access)** di **Expo SDK 58**, mencakup akses perangkat keras utama (`expo-location`, `expo-document-picker`, `expo-camera`) dan library perangkat tambahan (`expo-battery`, `expo-device`, `expo-haptics`, `expo-clipboard`).

> [!NOTE]
> Seluruh kode modifikasi di Bagian 5 ditulis **hanya sebagai referensi siap pakai di panduan ini** tanpa mengubah kodingan aplikasi aktif saat ini.

---

## 📋 Daftar Isi

1. [Kriteria Penilaian Modul 5 & Pemetaan Kode (100%)](#1-kriteria-penilaian-modul-5--pemetaan-kode-100)
2. [Cara Menjalankan Aplikasi (Expo SDK 58)](#2-cara-menjalankan-aplikasi-expo-sdk-58)
3. [Penjelasan Detail Kodingan Terbaru Modul 5](#3-penjelasan-detail-kodingan-terbaru-modul-5)
   - [A. Hub Akses Perangkat & Library Tambahan (`src/app/device-access.tsx`)](#a-hub-akses-perangkat--library-tambahan)
   - [B. Codelab 1: Location / GPS (`src/app/location.tsx`)](#b-codelab-1-location--gps)
   - [C. Codelab 2: Document Picker (`src/app/document.tsx`)](#c-codelab-2-document-picker)
   - [D. Codelab 3: Camera Access (`src/app/camera.tsx`)](#d-codelab-3-camera-access)
   - [E. Navigasi dari Halaman Utama & Pendaftaran Stack (`index.tsx` & `_layout.tsx`)](#e-navigasi-dari-halaman-utama--pendaftaran-stack)
4. [Bank Jawaban Pertanyaan Asisten Laboratorium (15%)](#4-bank-jawaban-pertanyaan-asisten-laboratorium-15)
5. [Bank Tantangan Live Modification (15%) — Kode Lengkap Siap Pakai](#5-bank-tantangan-live-modification-15--kode-lengkap-siap-pakai)
   - [Skenario 1: Buat 1 Page Baru + Tombol Pindah Terhubung dari Halaman Utama](#skenario-1-buat-1-page-baru--tombol-pindah-terhubung-dari-halaman-utama)
   - [Skenario 2: Tambah 1 Fitur Akses Perangkat Baru (`expo-network` — Cek Koneksi WiFi)](#skenario-2-tambah-1-fitur-akses-perangkat-baru-expo-network--cek-koneksi-wifi)
   - [Skenario 3: Tambah Fitur Sensor Gerak (`expo-sensors` Accelerometer — Kocok Menu)](#skenario-3-tambah-fitur-sensor-gerak-expo-sensors-accelerometer--kocok-menu)
   - [Skenario 4: Lokasi Akurasi Tinggi (`Accuracy.High`) + Timestamp GPS](#skenario-4-lokasi-akurasi-tinggi-accuracyhigh--timestamp-gps)
   - [Skenario 5: Filter Tipe Dokumen (PDF/Gambar) & Multiple Selection](#skenario-5-filter-tipe-dokumen-pdfgambar--multiple-selection)
   - [Skenario 6: Kontrol Lampu Flash / Torch pada Kamera (`enableTorch`)](#skenario-6-kontrol-lampu-flash--torch-pada-kamera-enabletorch)
   - [Skenario 7: Peringatan Baterai Lemah (`batteryLevel < 0.20`)](#skenario-7-peringatan-baterai-lemah-batterylevel--020)
   - [Skenario 8: Tambah Efek Getar Haptics pada Tombol Pesan di Halaman Utama](#skenario-8-tambah-efek-getar-haptics-pada-tombol-pesan-di-halaman-utama)

---

## 1. Kriteria Penilaian Modul 5 & Pemetaan Kode (100%)

Sesuai rubrik resmi Modul 5 (Halaman 46):

| Kriteria Penilaian | Bobot | Implementasi di Kodingan Kafe Koding | Status |
|---|:---:|---|:---:|
| **Codelab 1 - 3** | **40%** | [src/app/location.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/location.tsx), [src/app/document.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/document.tsx), [src/app/camera.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/camera.tsx) | ✅ Lengkap |
| **Gunakan min. 1 library Expo Device Access dari modul** | **10%** | Ketiganya (`expo-location`, `expo-document-picker`, `expo-camera`) terpasang & berjalan | ✅ Lengkap |
| **Gunakan min. 1 library Expo Device Access lainnya** *(kecuali location, camera, document-picker)* | **10%** | 4 library sekaligus: `expo-battery`, `expo-device`, `expo-haptics`, `expo-clipboard` di [src/app/device-access.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/device-access.tsx) & [src/app/index.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/index.tsx) | ✅ Lengkap |
| **PDF 5–10 halaman dokumentasi alur logika kode** | **10%** | Disusun kelompok berdasarkan penjelasan alur di Bagian 3 dokumen ini | 📝 Siap Susun |
| **Jawab pertanyaan aslab** | **15%** | Bank tanya-jawab di Bagian 4 | ✅ Siap Uji |
| **Selesaikan modifikasi kode (Live Coding)** | **15%** | 8 skenario lengkap di Bagian 5 | ✅ Siap Uji |
| **TOTAL** | **100%** | | **Siap Demo** |

---

## 2. Cara Menjalankan Aplikasi (Expo SDK 58)

```bash
npm install --legacy-peer-deps
npx expo start --go
```

> [!TIP]
> Fitur `expo-camera`, `expo-location`, `expo-battery`, dan `expo-haptics` paling akurat diuji langsung menggunakan aplikasi **Expo Go** di HP fisik (Android/iOS), bukan hanya browser web.

---

## 3. Penjelasan Detail Kodingan Terbaru Modul 5

Semua file Modul 5 mengikuti struktur rapi berbasis *Table of Contents* (`1.1 IMPORTS SECTION`, `1.2 EXPORT DEFAULT FUNCTION`, `2.1 STATE SECTION`, `2.2 FUNCTION SECTION`, `2.3/2.4 RENDER SECTION`, `1.3 STYLESHEET SECTION`) sesuai pedoman Modul 5.

### A. Hub Akses Perangkat & Library Tambahan
**Lokasi:** [src/app/device-access.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/device-access.tsx)

Halaman ini berfungsi sebagai pusat (*hub*) seluruh fitur perangkat Modul 5 sekaligus memenuhi kriteria **10% library Device Access lainnya**:
- **Baris 15–18:** Mengimpor `expo-battery`, `expo-clipboard`, `expo-device`, dan `expo-haptics`.
- **Baris 52–53 (`useBatteryLevel`, `useBatteryState`):** Hook reaktif dari `expo-battery` yang memantau persentase baterai (`0.0` s.d. `1.0`) dan status pengisian (`CHARGING`, `FULL`, `UNPLUGGED`) secara real-time, lalu diformat oleh helper `formatBatteryState()` (Baris 32–43).
- **Baris 61 (`Device.brand`, `Device.modelName`, `Device.osName`, `Device.osVersion`):** Mengambil identitas perangkat keras dan sistem operasi pengguna dari `expo-device`.
- **Baris 64–79 (`triggerHaptic` & `handleNavigate`):** Memberikan umpan balik getar fisik (`Haptics.impactAsync`) saat pengguna menekan menu navigasi ke `/location`, `/document`, atau `/camera` (dengan penjaga `Platform.OS !== "web"` agar aman di web).
- **Baris 81–92 (`handleCopyDeviceInfo`):** Menyalin ringkasan info perangkat ke papan klip sistem menggunakan `Clipboard.setStringAsync(deviceSummary)` lalu memicu getaran sukses `Haptics.notificationAsync`.

---

### B. Codelab 1: Location / GPS
**Lokasi:** [src/app/location.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/location.tsx)

Menerapkan `expo-location` dengan studi kasus **Lokasi Pengantaran & Estimasi Ongkir Kafe Koding**:
- **State Utama (Baris 70–73):**
  - `location`: bertipe `Location.LocationObject | null` (nilai awal `null`).
  - `isLoading`, `errorMessage`, `copiedMessage` untuk feedback UI yang responsif.
- **Alur Fungsi `getLocation()` (Baris 76–103):**
  1. Meminta izin lokasi foreground dengan `const { status } = await Location.requestForegroundPermissionsAsync();` (mengembalikan `PermissionStatus`).
  2. Jika `status !== "granted"`, set pesan error, tampilkan `Alert.alert`, dan hentikan eksekusi (`return`).
  3. Jika diizinkan, ambil posisi terkini lewat `await Location.getCurrentPositionAsync({})` dan simpan ke `setLocation(currentLocation)`.
  4. Berikan getar sukses `Haptics.notificationAsync(Success)`.
- **Integrasi Kafe Koding (Baris 42–65 & 116–128):**
  - Menggunakan fungsi lokal `calculateDistanceKm()` (rumus Haversine) untuk menghitung jarak dari koordinat pengguna ke koordinat statis Outlet Kafe Koding (`KAFE_COORDS`: `-7.9211, 112.5992`) serta menghitung estimasi ongkir (`deliveryFee`) tanpa perlu API eksternal.
- **Null-Safety & Conditional Rendering (Baris 179–244):**
  - Blok hasil `{location && ( ... )}` hanya dirender setelah `location` tidak lagi `null`, menampilkan `latitude`, `longitude`, `accuracy` (dalam meter), jarak km, estimasi ongkir, serta tombol **Salin Koordinat** (`Clipboard.setStringAsync`).

---

### C. Codelab 2: Document Picker
**Lokasi:** [src/app/document.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/document.tsx)

Menerapkan `expo-document-picker` untuk fitur **Unggah Bukti Bayar / Struk**:
- **State Utama (Baris 42–45):**
  - `document`: bertipe `DocumentPicker.DocumentPickerAsset | null`.
- **Alur Fungsi `pickDocument()` (Baris 48–72):**
  1. Memanggil `const result = await DocumentPicker.getDocumentAsync({});` untuk membuka antarmuka pemilih file bawaan OS (tidak memerlukan prompt izin runtime seperti GPS/Kamera).
  2. Menangani *union type* `DocumentPickerResult`:
     - Jika `!result.canceled` (`DocumentPickerSuccessResult`), ambil berkas pertama dari array `result.assets[0]` dan simpan ke `setDocument(...)`.
     - Jika dibatalkan (`DocumentPickerCanceledResult`), tampilkan status `"Pemilihan dokumen dibatalkan oleh pengguna."` tanpa menyebabkan crash.
- **Tampilan Metadata (Baris 118–171):**
  - Dengan conditional rendering `{document && ( ... )}`, layar menampilkan `document.name`, `document.size` (dalam bytes), `document.mimeType`, `document.uri`, serta tombol **Salin URI File** (`handleCopyUri`, Baris 74–82) menggunakan `expo-clipboard`.

---

### D. Codelab 3: Camera Access
**Lokasi:** [src/app/camera.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/camera.tsx)

Menerapkan `expo-camera` untuk fitur **Kamera Foto Pesanan**:
- **State & Ref (Baris 33–36):**
  - `const [permission, requestPermission] = useCameraPermissions();` (hook resmi Expo Camera).
  - `facing`: bertipe `CameraType` (`"back"` atau `"front"`).
  - `photoUri`: menyimpan URI hasil jepretan foto untuk preview.
  - `cameraRef`: `useRef<CameraView | null>(null)` untuk memanggil metode pengambilan gambar.
- **Fungsi Kontrol (Baris 39–67):**
  - `toggleCameraFacing()`: mengganti kamera `"back"` ↔ `"front"` disertai haptic feedback ringan.
  - `takePhoto()`: memanggil `await cameraRef.current.takePictureAsync({ quality: 0.7 })` dan menyimpan `captured.uri` ke `photoUri`.
- **Conditional Rendering Berlapis (Baris 70–125):**
  1. `if (!permission)`: tampilkan teks loading `"Memeriksa permission kamera..."`.
  2. `if (!permission.granted)`: tampilkan kartu permintaan izin beserta tombol `"Izinkan Kamera"` (`onPress={requestPermission}`).
  3. `if (photoUri)`: tampilkan hasil foto (`<Image source={{ uri: photoUri }} />`) dan tombol `"Ambil Ulang"`.
- **Main Render (Baris 128–166):**
  - Merender `<CameraView ref={cameraRef} style={styles.camera} facing={facing} />` dengan `flex: 1` (Baris 222–224) agar tampilan kamera muncul memenuhi ruang layar, lengkap dengan overlay badge arah kamera serta tombol **Ganti Kamera** dan **Ambil Foto**.

---

### E. Navigasi dari Halaman Utama & Pendaftaran Stack
- **[src/app/index.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/index.tsx):**
  - Baris 2: `import * as Haptics from "expo-haptics";`
  - Baris 325–335: Tombol **"Perangkat"** pada banner header yang mengarahkan ke `/device-access`.
  - Baris 558–568: Tombol **"Device Access"** pada footer navigasi yang juga mengarahkan ke `/device-access`.
- **[src/app/_layout.tsx](file:///c:/Users/Rizqi%20Maulana/OneDrive/Documents/Demo%20Mobile/Project-Mobile-Duo-Trio/src/app/_layout.tsx#L168-L196):**
  - Baris 168–196: Mendaftarkan 4 screen baru ke Expo Router `<Stack>`: `device-access`, `location`, `document`, dan `camera`.

---

## 4. Bank Jawaban Pertanyaan Asisten Laboratorium (15%)

### Q1: Bagaimana mekanisme aplikasi React Native/Expo mengakses perangkat keras seperti GPS atau Kamera?
> **Jawaban:**  
> Aplikasi tidak mengontrol perangkat keras secara langsung. Kode JavaScript/TypeScript memanggil API dari pustaka Expo (seperti `expo-location` atau `expo-camera`), lalu pustaka tersebut berkomunikasi melalui *native bridge* dengan sistem operasi Android/iOS. OS kemudian memeriksa izin pengguna sebelum memberikan akses ke sensor atau hardware.

### Q2: Mengapa kita harus menggunakan `async/await` dan memeriksa `PermissionStatus` sebelum mengambil lokasi?
> **Jawaban:**  
> Meminta izin (`requestForegroundPermissionsAsync()`) dan membaca GPS (`getCurrentPositionAsync()`) membutuhkan waktu dan bergantung pada respon pengguna maupun satelit/jaringan, sehingga bersifat asinkron (*mengembalikan Promise*). Kita wajib memeriksa `status === "granted"` terlebih dahulu agar aplikasi tidak crash atau melempar error izin ditolak saat mengakses data GPS.

### Q3: Mengapa pada `location.tsx` dan `document.tsx` kita menggunakan conditional rendering seperti `{location && (...)}`?
> **Jawaban:**  
> Karena nilai awal state-nya adalah `null` (`useState<Location.LocationObject | null>(null)`). Jika kita langsung mengakses `location.coords.latitude` sebelum tombol ditekan, TypeScript akan memunculkan error `'location' is possibly 'null'` dan aplikasi akan crash saat runtime. Conditional rendering memastikan komponen hasil hanya dirender ketika data sudah tersedia.

### Q4: Jelaskan perbedaan `DocumentPickerSuccessResult` dan `DocumentPickerCanceledResult`, serta mengapa kita memakai `result.assets[0]`!
> **Jawaban:**  
> `DocumentPicker.getDocumentAsync()` mengembalikan union type `DocumentPickerResult`. Jika pengguna membatalkan pemilihan, tipe yang kembali adalah `DocumentPickerCanceledResult` dengan `canceled: true` dan `assets: null`. Jika berhasil, tipenya adalah `DocumentPickerSuccessResult` dengan `canceled: false` dan properti `assets` berupa array `DocumentPickerAsset[]` (karena fitur mendukung opsi `multiple: true`). Karena secara default hanya memilih satu file, kita mengambil elemen pertama dengan `result.assets[0]`.

### Q5: Mengapa `expo-document-picker` tidak memerlukan prompt `requestPermission` seperti GPS atau Kamera?
> **Jawaban:**  
> Karena `getDocumentAsync()` memanggil antarmuka pemilih file bawaan sistem operasi (*System File Picker UI*). Pengguna sendiri yang secara aktif memilih file mana yang ingin diberikan ke aplikasi melalui UI OS, sehingga tidak perlu izin akses penyimpanan penuh di awal.

### Q6: Mengapa pada `CameraView` kita wajib memberikan `style={{ flex: 1 }}`?
> **Jawaban:**  
> Meskipun izin kamera sudah diberikan (`permission.granted === true`) dan `<CameraView />` sudah dirender, jika pembungkus `<View>` dan `<CameraView />` tidak diberi dimensi atau `flex: 1`, ukurannya akan bernilai `0x0` sehingga layar terlihat kosong/putih.

### Q7: Sebutkan library Device Access lain yang kelompok kalian gunakan di luar 3 materi utama modul!
> **Jawaban:**  
> Di `src/app/device-access.tsx` dan halaman terkait, kami mengimplementasikan 4 library tambahan: **`expo-battery`** (`useBatteryLevel`, `useBatteryState`), **`expo-device`** (`Device.brand`, `Device.modelName`, `Device.osName`), **`expo-haptics`** (`impactAsync`, `notificationAsync`), dan **`expo-clipboard`** (`setStringAsync`).

---

## 5. Bank Tantangan Live Modification (15%) — Kode Lengkap Siap Pakai

Berikut kumpulan kode siap tempel untuk skenario modifikasi langsung (*live coding*) oleh asisten lab.

---

### 📌 Skenario 1: Buat 1 Page Baru + Tombol Pindah Terhubung dari Halaman Utama
**Permintaan Aslab:** *"Buat satu halaman baru (misalnya Info Kafe / Promo Member), daftarkan di navigasi, dan buat tombol di halaman utama agar bisa berpindah ke halaman baru tersebut."*

#### Langkah 1 — Buat file baru `src/app/info-kafe.tsx`:
```tsx
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CoffeeTheme } from "@/constants/theme";

export default function InfoKafeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name="cafe-outline" size={36} color={CoffeeTheme.colors.brand} />
        <Text style={styles.title}>Info & Promo Kafe Koding</Text>
        <Text style={styles.desc}>
          Buka setiap hari pukul 08.00 – 22.00 WIB di Kampus III UMM.
          Diskon 15% untuk mahasiswa dengan menunjukkan kartu member digital.
        </Text>

        <Pressable style={styles.button} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={16} color="#ffffff" />
          <Text style={styles.buttonText}>Kembali ke Beranda</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CoffeeTheme.colors.canvas,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: CoffeeTheme.colors.surface,
    borderRadius: CoffeeTheme.radii.md,
    borderWidth: 1,
    borderColor: CoffeeTheme.colors.border,
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: CoffeeTheme.colors.textPrimary,
    textAlign: "center",
  },
  desc: {
    fontSize: 13,
    lineHeight: 20,
    color: CoffeeTheme.colors.textSecondary,
    textAlign: "center",
  },
  button: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: CoffeeTheme.colors.brand,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: CoffeeTheme.radii.md,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
});
```

#### Langkah 2 — Daftarkan rute di `src/app/_layout.tsx` (di dalam `<Stack>`):
```tsx
<Stack.Screen
  name="info-kafe"
  options={{
    title: "Info Kafe Koding",
    headerTitleAlign: "center",
  }}
/>
```

#### Langkah 3 — Tambahkan tombol navigasi di `src/app/index.tsx` (di dalam `footerButtonsRow`):
```tsx
<TouchableOpacity
  style={styles.footerButton}
  onPress={() => router.push("/info-kafe" as any)}
>
  <Ionicons
    name="information-circle-outline"
    size={12}
    color={CoffeeTheme.colors.textSecondary}
  />
  <Text style={styles.footerButtonText}>Info Kafe</Text>
</TouchableOpacity>
```

---

### 📌 Skenario 2: Tambah 1 Fitur Akses Perangkat Baru (`expo-network` — Cek Koneksi WiFi)
**Permintaan Aslab:** *"Tambahkan 1 fitur akses perangkat baru selain yang sudah ada (misal cek status jaringan/WiFi perangkat dengan `expo-network`)."*

#### Langkah 1 — Instal library (jika belum terpasang):
```bash
npx expo install expo-network
```

#### Langkah 2 — Tambahkan di `src/app/device-access.tsx`:
```tsx
// 1. Di bagian IMPORT:
import * as Network from "expo-network";
import React, { useEffect, useState } from "react";

// 2. Di bagian STATE:
const [networkState, setNetworkState] = useState<Network.NetworkState | null>(null);

// 3. Di bagian FUNCTION / EFFECT:
const checkNetwork = async () => {
  const state = await Network.getNetworkStateAsync();
  setNetworkState(state);
};

useEffect(() => {
  void checkNetwork();
}, []);

// 4. Di bagian RENDER (tambahkan di dalam infoPanel):
<View style={styles.divider} />
<View style={styles.metricRow}>
  <Text style={styles.metricLabel}>Koneksi Jaringan (expo-network)</Text>
  <Text style={styles.metricValue}>
    {networkState?.isConnected
      ? `Terhubung (${networkState.type})`
      : "Tidak Terhubung"}
  </Text>
</View>
```

---

### 📌 Skenario 3: Tambah Fitur Sensor Gerak (`expo-sensors` Accelerometer — Kocok Menu)
**Permintaan Aslab:** *"Gunakan sensor perangkat seperti Accelerometer agar ketika HP digoyangkan / dibaca sensornya, muncul koordinat gerak atau aksi acak menu."*

#### Langkah 1 — Instal library:
```bash
npx expo install expo-sensors
```

#### Langkah 2 — Buat komponen / blok kode di `src/app/device-access.tsx` atau halaman baru `src/app/sensor.tsx`:
```tsx
import { Accelerometer } from "expo-sensors";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function SensorScreen() {
  const [{ x, y, z }, setData] = useState({ x: 0, y: 0, z: 0 });
  const [subscription, setSubscription] = useState<any>(null);

  const subscribe = () => {
    Accelerometer.setUpdateInterval(500);
    setSubscription(Accelerometer.addListener(setData));
  };

  const unsubscribe = () => {
    subscription && subscription.remove();
    setSubscription(null);
  };

  useEffect(() => {
    subscribe();
    return () => unsubscribe();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sensor Accelerometer</Text>
      <Text style={styles.value}>X: {x.toFixed(2)}</Text>
      <Text style={styles.value}>Y: {y.toFixed(2)}</Text>
      <Text style={styles.value}>Z: {z.toFixed(2)}</Text>
      <Pressable
        style={styles.btn}
        onPress={subscription ? unsubscribe : subscribe}
      >
        <Text style={styles.btnText}>
          {subscription ? "Jeda Sensor" : "Aktifkan Sensor"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", gap: 8 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  value: { fontSize: 15, fontVariant: ["tabular-nums"] },
  btn: { marginTop: 12, backgroundColor: "#6f4e37", padding: 12, borderRadius: 8 },
  btnText: { color: "#fff", fontWeight: "700" },
});
```

---

### 📌 Skenario 4: Lokasi Akurasi Tinggi (`Accuracy.High`) + Timestamp GPS
**Permintaan Aslab:** *"Ubah pengambilan lokasi agar menggunakan akurasi tinggi (`Location.Accuracy.High`) dan tampilkan waktu pengambilan (`location.timestamp`)."*

**Taruh di:** `src/app/location.tsx`
```typescript
// 1. Di dalam fungsi getLocation() (sekitar baris 90):
const currentLocation = await Location.getCurrentPositionAsync({
  accuracy: Location.Accuracy.High,
});
setLocation(currentLocation);
```
```tsx
// 2. Di dalam blok {location && (...)} (sekitar baris 205):
<View style={styles.divider} />
<View style={styles.row}>
  <Text style={styles.label}>Waktu Pengambilan</Text>
  <Text style={styles.value}>
    {new Date(location.timestamp).toLocaleTimeString("id-ID")}
  </Text>
</View>
```

---

### 📌 Skenario 5: Filter Tipe Dokumen (PDF/Gambar) & Multiple Selection
**Permintaan Aslab:** *"Batasi document picker agar hanya bisa memilih file PDF atau gambar, atau izinkan memilih lebih dari 1 file sekaligus."*

**Taruh di:** `src/app/document.tsx` (di dalam `pickDocument()`, baris 53):
```typescript
// Filter hanya PDF dan Gambar:
const result = await DocumentPicker.getDocumentAsync({
  type: ["application/pdf", "image/*"],
  copyToCacheDirectory: true,
});

// Atau jika diminta multiple selection:
// const result = await DocumentPicker.getDocumentAsync({ multiple: true });
// Lalu jumlah file yang dipilih bisa dibaca lewat: result.assets.length
```

---

### 📌 Skenario 6: Kontrol Lampu Flash / Torch pada Kamera (`enableTorch`)
**Permintaan Aslab:** *"Tambahkan tombol untuk menyalakan dan mematikan lampu flash/torch saat kamera aktif."*

**Taruh di:** `src/app/camera.tsx`
```tsx
// 1. Tambahkan state baru di baris 36:
const [torchEnabled, setTorchEnabled] = useState<boolean>(false);

// 2. Tambahkan prop enableTorch pada <CameraView /> di baris 130:
<CameraView
  ref={cameraRef}
  style={styles.camera}
  facing={facing}
  enableTorch={torchEnabled}
/>

// 3. Tambahkan tombol toggle di dalam buttonRow (baris 142):
<Pressable
  style={({ pressed }) => [
    styles.controlButton,
    pressed && styles.buttonPressed,
  ]}
  onPress={() => setTorchEnabled((prev) => !prev)}
>
  <Ionicons
    name={torchEnabled ? "flash" : "flash-outline"}
    size={18}
    color="#ffffff"
  />
  <Text style={styles.controlButtonText}>
    {torchEnabled ? "Flash ON" : "Flash OFF"}
  </Text>
</Pressable>
```

---

### 📌 Skenario 7: Peringatan Baterai Lemah (`batteryLevel < 0.20`)
**Permintaan Aslab:** *"Tampilkan pesan peringatan jika persentase baterai perangkat di bawah 20%."*

**Taruh di:** `src/app/device-access.tsx` (tepat di bawah `infoPanel`, sekitar baris 235):
```tsx
{batteryLevel !== null && batteryLevel >= 0 && batteryLevel < 0.2 && (
  <View style={[styles.infoPanel, { borderColor: "#dc2626", marginTop: 10 }]}>
    <Text style={{ color: "#dc2626", fontWeight: "700", fontSize: 12 }}>
      Peringatan: Daya baterai di bawah 20%, segera isi daya perangkat Anda.
    </Text>
  </View>
)}
```

---

### 📌 Skenario 8: Tambah Efek Getar Haptics pada Tombol Pesan di Halaman Utama
**Permintaan Aslab:** *"Tambahkan efek getar haptic saat user menekan tombol tambah ke keranjang."*

**Taruh di:** `src/app/index.tsx` (di dalam handler `addToCart` atau tombol tambah keranjang, memanfaatkan `import * as Haptics from "expo-haptics"` yang sudah ada di baris 2):
```typescript
if (Platform.OS !== "web") {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}
```
