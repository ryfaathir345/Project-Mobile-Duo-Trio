/**
 * Utilitas koordinat, jarak Haversine, dan simulasi ongkos kirim
 * di sekitar Universitas Muhammadiyah Malang (UMM Kampus III, radius ~5 km).
 *
 * CATATAN: Seluruh titik lokasi restoran adalah DATA SIMULASI untuk kebutuhan demonstrasi.
 */

export const UMM_CENTER = {
  name: 'UMM Kampus III Malang (Titik Referensi)',
  latitude: -7.9211,
  longitude: 112.5992,
};

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // radius bumi dalam km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = R * c;
  return Math.round(km * 100) / 100;
}

/**
 * Simulasi ongkos kirim (integer Rupiah):
 * - Jarak <= 1 km: Rp5.000 (tarif minimum)
 * - Setiap km berikutnya: +Rp2.500/km (dibulatkan ke kelipatan Rp500)
 * - Batas simulasi maks Rp25.000
 */
export function estimateShippingFee(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 1) {
    return 5000;
  }
  const raw = 5000 + (distanceKm - 1) * 2500;
  const rounded = Math.round(raw / 500) * 500;
  return Math.min(25000, Math.max(5000, Math.round(rounded)));
}

export function isGoogleMapsConfigured(): boolean {
  const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  return Boolean(key && key.trim().length > 10);
}
