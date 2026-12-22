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
