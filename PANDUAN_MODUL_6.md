# Implementasi Demo Modul 6 — Push Notification

Project ini sudah ditambahkan fitur Modul 6 pada aplikasi Kafe Koding.

## Implementasi
1. `src/services/notificationService.ts`
   - konfigurasi foreground handler;
   - notifikasi instan;
   - notifikasi tertunda;
   - alarm harian;
   - pembatalan berdasarkan notification ID;
   - pendaftaran push token (perangkat fisik, channel Android, izin, projectId).
2. `src/app/notifications.tsx`
   - layar uji notifikasi lokal, alarm harian, pembatalan, dan tampilan/copy Expo Push Token.
3. `src/app/_layout.tsx`
   - response listener, received listener, cold-start handler, dan pembersihan subscription;
   - payload `screen` diarahkan ke `/`, `/missions`, `/notifications`, atau `/vault`.
4. `src/app/index.tsx`
   - tombol **Notifikasi** pada header halaman utama.

## Langkah menjalankan
1. Buka folder project dan jalankan `npm install`.
2. Jalankan `npx expo install expo-notifications` jika dependency belum terpasang.
3. Jalankan `npx expo start --go` lalu scan QR melalui Expo Go untuk menguji notifikasi lokal. Untuk remote push Android, Expo Go tidak mendukungnya sejak SDK 53; wajib menggunakan development build.
4. Dari halaman utama tekan **Notifikasi**.
5. Uji notifikasi instan dan tertunda. Izinkan notifikasi saat dialog OS muncul.
6. Uji alarm harian dengan waktu beberapa menit ke depan.
7. Tekan **Batalkan Notifikasi Terakhir** sebelum waktu pemicu untuk menguji pembatalan spesifik.

## Pengaturan remote push yang wajib diselesaikan di akun Expo/Firebase
- Push token memerlukan `projectId` EAS yang valid. Dokumentasi Expo SDK 58 merekomendasikan `expo-notifications` versi `~58.1.12` (sudah dicantumkan di package.json). Inisialisasi dengan `npx eas-cli@latest project:init` atau `eas project:init`, lalu masukkan projectId yang diberikan ke konfigurasi Expo (`extra.eas.projectId`).
- Untuk Android remote push sesuai Modul 6, buat Firebase project, daftarkan Android app dengan package name yang sama, unduh `google-services.json`, atur `android.googleServicesFile`, lalu unggah Firebase Service Account JSON ke EAS Credentials untuk FCM HTTP v1. Jangan commit Service Account JSON atau rahasia ke Git.
- Setelah konfigurasi selesai, rebuild development/production app bila diminta oleh Expo. Token remote push tidak dapat diuji secara penuh hanya dari web atau emulator; gunakan perangkat fisik.
- Buka `https://expo.dev/notifications`, tempel token, isi judul/isi dan data JSON. Contoh payload:
  `{"screen":"/missions","orderId":"ORD-771"}`.
- Push payload yang berisi `screen` akan membuka route yang diizinkan saat notifikasi diketuk, termasuk ketika aplikasi berada di background atau cold-start.

## Catatan
Konfigurasi Firebase dan EAS memerlukan akses akun milik pemilik project. File kredensial privat tidak disertakan dalam arsip ini.

Referensi kompatibilitas: dokumentasi Expo SDK 58 menyatakan remote push tidak tersedia di Expo Go Android mulai SDK 53; local notifications tetap dapat diuji di Expo Go. Gunakan development build untuk remote push.

---

## Mengatasi Error "EAS projectId belum ditemukan"
Error ini muncul di `src/services/notificationService.ts` karena `app.json` belum memiliki `extra.eas.projectId`.
- Jika ingin mengambil **Expo Push Token**:
  1. Jalankan di folder proyek: `npx eas-cli@latest project:init` (login ke akun Expo).
  2. Pastikan `extra.eas.projectId` otomatis tertulis di `app.json`.
- **Catatan Live Mod Lab:** Soal di proyektor menyatakan **tidak perlu remote push / Expo Push Token**. Fokus pada notifikasi lokal dengan `expo-notifications`.

---

## Panduan Lengkap: Cara Menambahkan Kembali Notifikasi Tertunda 5 Detik (Live Modification)
Saat ini tombol **Jadwalkan 5 Detik** sudah dihapus dari `src/app/notifications.tsx`. Fungsi `scheduleDelayedNotification` tetap ada di `src/services/notificationService.ts`.

Jika aslab meminta menambahkan kembali notifikasi 5 detik, lakukan 3 langkah di `src/app/notifications.tsx`:

### 1. Import `scheduleDelayedNotification`
```ts
import {
  cancelNotification,
  clearAllNotifications,
  registerForPushNotifications,
  scheduleDailyNotification,
  scheduleDelayedNotification, // <-- tambahkan ini
  sendInstantNotification,
} from "@/services/notificationService";
```

### 2. Tambahkan Handler `scheduleFiveSeconds`
Letakkan di dalam komponen `NotificationsScreen`, tepat di atas `scheduleDaily`:
```ts
const scheduleFiveSeconds = () =>
  run(async () => {
    const id = await scheduleDelayedNotification(5);
    setLastNotificationId(id);
  }, "Notifikasi tertunda dijadwalkan 5 detik lagi.");
```

### 3. Tambahkan Tombol di Card "1. Notifikasi Lokal"
Letakkan tepat di bawah tombol **Kirim Notifikasi Instan**:
```tsx
<TouchableOpacity
  style={styles.secondary}
  disabled={busy}
  onPress={() => void scheduleFiveSeconds()}
>
  <Ionicons name="timer-outline" size={18} color={CoffeeTheme.colors.brand} />
  <Text style={styles.secondaryText}>Jadwalkan 5 Detik</Text>
</TouchableOpacity>
```

> **Penjelasan:** `scheduleDelayedNotification(5)` menggunakan `trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, repeats: false }` dan mengembalikan `notificationId` yang disimpan ke state `lastNotificationId` agar bisa dibatalkan via tombol **Batalkan Notifikasi Terakhir**.

---

## Solusi Live Modification Sesuai Foto Proyektor Lab
Ketentuan soal lab:
- Pilih salah satu jenis notifikasi lokal (`expo-notifications`).
- Pakai Android channel & `identifier` tetap agar tidak dobel.
- Ketuk notifikasi → navigasi lewat `data` payload (`screen`).
- Tanpa install dependency baru & tanpa remote push / Expo Push Token.

### Opsi A: Terjadwal Harian dengan `identifier` Tetap & Bisa ON/OFF
Tambahkan di `src/services/notificationService.ts`:
```ts
const DAILY_REMINDER_ID = "kafe-koding-daily-reminder";

export async function toggleDailyReminder(enabled: boolean, hour = 8, minute = 0) {
  await ensureLocalNotificationPermission();
  await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);

  if (!enabled) return null;

  return Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID, // identifier tetap agar tidak dobel
    content: {
      title: "Waktunya mampir ke Kafe Koding ☕",
      body: "Cek menu dan promo hari ini!",
      sound: true,
      data: { screen: "/missions", source: "daily-reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}
```

### Opsi B: Berbasis Kondisi Data (Muncul Saat Ada Pesanan / Keranjang, Hilang Jika Kosong)
```ts
const ACTIVE_ORDER_ID = "kafe-koding-active-order";

export async function syncActiveOrderNotification(activeCount: number) {
  await ensureLocalNotificationPermission();

  if (activeCount <= 0) {
    await Notifications.dismissNotificationAsync(ACTIVE_ORDER_ID);
    return;
  }

  await Notifications.scheduleNotificationAsync({
    identifier: ACTIVE_ORDER_ID,
    content: {
      title: "Pesanan Sedang Diproses ☕",
      body: `Ada ${activeCount} pesanan aktif di Kafe Koding.`,
      sound: true,
      data: { screen: "/missions", source: "active-order" },
    },
    trigger: null,
  });
}
```
