import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Wrapper penyimpanan lokal lintas platform yang persisten.
 * - Web: window.localStorage
 * - Native (iOS/Android): expo-secure-store dengan chunking otomatis
 *   agar aman melewati batas ~2048 byte per key pada Android Keystore.
 */

const CHUNK_SIZE = 1800;

function sanitizeKey(key: string): string {
  // SecureStore hanya mengizinkan alfanumerik, '.', '-', '_'
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function getStorageItem(rawKey: string): Promise<string | null> {
  const key = sanitizeKey(rawKey);
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    }

    const meta = await SecureStore.getItemAsync(`${key}.__chunks`);
    if (meta) {
      const count = parseInt(meta, 10);
      if (Number.isFinite(count) && count > 0) {
        const parts: string[] = [];
        for (let i = 0; i < count; i++) {
          const part = await SecureStore.getItemAsync(`${key}.__c${i}`);
          if (part === null) return null;
          parts.push(part);
        }
        return parts.join('');
      }
    }

    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.warn(`[storage] gagal membaca key "${key}":`, error);
    return null;
  }
}

export async function setStorageItem(rawKey: string, value: string): Promise<void> {
  const key = sanitizeKey(rawKey);
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }

    // Bersihkan chunk lama jika ada
    await clearChunkMeta(key);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    // Hapus nilai single lama agar tidak membengkak
    await SecureStore.deleteItemAsync(key).catch(() => {});
    const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
    for (let i = 0; i < totalChunks; i++) {
      const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      await SecureStore.setItemAsync(`${key}.__c${i}`, slice);
    }
    await SecureStore.setItemAsync(`${key}.__chunks`, String(totalChunks));
  } catch (error) {
    console.warn(`[storage] gagal menyimpan key "${key}":`, error);
  }
}

async function clearChunkMeta(key: string): Promise<void> {
  const meta = await SecureStore.getItemAsync(`${key}.__chunks`).catch(() => null);
  if (meta) {
    const count = parseInt(meta, 10);
    if (Number.isFinite(count) && count > 0) {
      for (let i = 0; i < count; i++) {
        await SecureStore.deleteItemAsync(`${key}.__c${i}`).catch(() => {});
      }
    }
    await SecureStore.deleteItemAsync(`${key}.__chunks`).catch(() => {});
  }
}

export async function removeStorageItem(rawKey: string): Promise<void> {
  const key = sanitizeKey(rawKey);
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      return;
    }

    await clearChunkMeta(key);
    await SecureStore.deleteItemAsync(key).catch(() => {});
  } catch (error) {
    console.warn(`[storage] gagal menghapus key "${key}":`, error);
  }
}

export async function getStorageJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await getStorageItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function setStorageJson<T>(key: string, value: T): Promise<void> {
  await setStorageItem(key, JSON.stringify(value));
}
